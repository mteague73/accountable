from datetime import date, datetime

import pytest
from conftest import NOW, TODAY
from sqlalchemy import event

from accountable.database import engine_for


@pytest.fixture
def board(add) -> dict[str, int]:
    """Three cards in New, two in Proposal, one in Won and nothing anywhere else."""
    return {
        "a": add.deal("a", stage="new", probability=15),
        "b": add.deal("b", stage="new"),
        "c": add.deal("c", stage="new"),
        "d": add.deal("d", stage="proposal", probability=50),
        "e": add.deal("e", stage="proposal", probability=50),
        "f": add.deal("f", stage="won", probability=100, close_date=date(2026, 11, 2)),
    }


@pytest.fixture
def move(api, board):
    def move(name: str, stage: str, above: str | None):
        return api.post(
            f"/deals/{board[name]}/move", json={"stage": stage, "before_id": board[above] if above else None}
        )

    return move


def column(api, stage: str) -> str:
    return "".join(row["name"] for row in api.get("/deals").json() if row["stage"] == stage)


def history(api, deal_id: int) -> list[dict]:
    return [row for row in api.get(f"/deals/{deal_id}").json()["timeline"] if row["kind"] == "stage_change"]


@pytest.mark.parametrize(("above", "expected"), [("d", "ade"), ("e", "dae"), (None, "dea")])
def test_to_the_top_middle_and_bottom_of_another_column(api, move, above, expected):
    reply = move("a", "proposal", above)
    assert reply.status_code == 200
    assert (reply.json()["stage"], reply.json()["probability"]) == ("proposal", 50)
    assert column(api, "proposal") == expected
    assert column(api, "new") == "bc"


def test_to_an_empty_column(api, move):
    assert move("b", "negotiation", None).json()["probability"] == 75
    assert column(api, "negotiation") == "b"


@pytest.mark.parametrize(
    ("name", "above", "expected"),
    [
        ("c", "a", "cab"),
        ("c", "b", "acb"),
        ("a", "c", "bac"),
        ("a", None, "bca"),
        ("a", "b", "abc"),
        ("c", None, "abc"),
    ],
)
def test_within_its_own_column_only_its_place_changes(api, board, move, name, above, expected):
    before = api.get(f"/deals/{board[name]}").json()
    assert move(name, "new", above).status_code == 200
    assert column(api, "new") == expected
    assert api.get(f"/deals/{board[name]}").json() == before
    assert history(api, board[name]) == []


def test_many_moves_to_the_same_place_keep_their_order(api, move):
    for name in "abcab":
        move(name, "proposal", "e")
    assert column(api, "proposal") == "dcabe"


def test_each_move_to_another_stage_adds_one_entry(api, board, move):
    move("a", "proposal", None)
    move("a", "proposal", "d")
    move("a", "negotiation", None)
    entries = history(api, board["a"])
    assert [(row["from_stage"], row["to_stage"]) for row in entries] == [
        ("proposal", "negotiation"),
        ("new", "proposal"),
    ]
    assert all(row["deal"] == {"id": board["a"], "name": "a"} for row in entries)


@pytest.mark.parametrize(("stage", "probability"), [("won", 100), ("lost", 0)])
def test_closing_a_deal_sets_its_close_date_to_today(api, move, stage, probability):
    moved = move("a", stage, None).json()
    assert (moved["stage"], moved["probability"], moved["close_date"]) == (stage, probability, TODAY.isoformat())


def test_moving_back_to_an_open_stage_keeps_the_close_date(move):
    moved = move("f", "negotiation", None).json()
    assert (moved["probability"], moved["close_date"]) == (75, "2026-11-02")


def test_reordering_the_won_column_keeps_the_date_it_was_won(api, board, move):
    move("a", "won", None)
    assert move("f", "won", None).json()["close_date"] == "2026-11-02"
    assert column(api, "won") == "af"


def test_a_place_above_a_card_that_has_moved_is_refused_and_changes_nothing(api, board, move):
    before = api.get("/deals").json()
    reply = move("a", "proposal", "b")
    assert reply.status_code == 409
    assert reply.json() == {"message": "The pipeline changed while you were moving this deal. Try again."}
    assert api.get("/deals").json() == before
    assert history(api, board["a"]) == []


def test_a_place_above_a_deleted_card_is_refused(api, board, move):
    api.delete(f"/deals/{board['d']}")
    assert move("a", "proposal", "d").status_code == 409


def test_an_unknown_stage_or_a_missing_place_is_refused(api, board):
    assert api.post(f"/deals/{board['a']}/move", json={"stage": "maybe", "before_id": None}).status_code == 422
    assert api.post(f"/deals/{board['a']}/move", json={"stage": "won"}).status_code == 422


def test_editing_the_stage_puts_the_card_at_the_top(api, board):
    api.patch(f"/deals/{board['b']}", json={"stage": "proposal"})
    assert column(api, "proposal") == "bde"
    assert column(api, "new") == "ac"


def test_a_move_that_fails_halfway_changes_nothing(api, board, move, empty_database):
    before = api.get("/deals").json()

    def fail_on_the_last_step(conn, cursor, statement, *_):
        if statement.startswith("UPDATE deals SET stage"):
            raise OSError("disk full")

    engine = engine_for(empty_database)
    event.listen(engine, "before_cursor_execute", fail_on_the_last_step)
    with pytest.raises(OSError, match="disk full"):
        move("a", "proposal", "d")
    event.remove(engine, "before_cursor_execute", fail_on_the_last_step)

    assert api.get("/deals").json() == before
    assert history(api, board["a"]) == []


def test_the_entry_has_the_time_of_the_move(api, board, move):
    move("a", "won", None)
    assert datetime.fromisoformat(history(api, board["a"])[0]["happened_at"]) == NOW
