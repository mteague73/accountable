"""The sample data: made-up companies, people, deals and activities, with dates worked out from now.

It's the same every time, apart from the dates. An open deal's dates count back from today, and a
closed deal's count back from the day it closed, so each story stays in order whatever day it is.
"""

from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

from accountable.rules import CLOSED_STAGES, OPEN_STAGES, USUAL_PROBABILITY

# Everything was added before the first thing that happened.
ADDED_DAYS_AGO = 480


@dataclass(frozen=True)
class SampleDeal:
    name: str
    organization: str
    contact: str
    stage: str
    value: int
    # When it closes. Open and lost: days from today. Won: months ago, and the day of that month.
    closes: int | tuple[int, int]
    # How many days before today, or before it closed, it was added and then moved to each stage.
    added: int
    moves: tuple[int, ...] = ()
    probability: int | None = None
    lost_from: str | None = None


@dataclass(frozen=True)
class Entry:
    """Something that happened. `days` counts back like its deal's dates, or from today without a deal."""

    days: int
    # The time of day, or a number of hours before now.
    at: str | float
    type: str
    text: str
    # On a deal it's the deal's main contact unless another is named, and "" means nobody.
    contact: str | None = None
    # A follow-up still to do: days from today.
    due: int | None = None
    # A follow-up that was done: days after the activity.
    done_after: int | None = None


# name, web address, industry, notes
ORGANIZATIONS = [
    ("Larkfield Logistics", "larkfield.example", "Logistics", "Runs 60 vans from two depots. Orders go through Priya."),
    ("Pellworth Hotels", "pellworth.example", "Hospitality", "Five hotels. Each manager has a small budget."),
    ("Maple & Finch Bakery", "maplefinch.example", "Food and drink", "Four bakeries and a wholesale kitchen."),
    ("Thornbury Schools", "thornbury.example", "Education", "Budgets are set each July. No visits in exam weeks."),
    ("Tamarack Foods", "tamarack.example", "Food and drink", None),
    ("Brightwater Dental", "brightwater.example", "Healthcare", "Three practices. Best reached before 9 AM."),
    ("Saltmarsh Brewing", "saltmarsh.example", "Food and drink", "Brewery and taproom. Busy from June to September."),
    ("Wexcombe Insurance", "wexcombe.example", "Insurance", "Everything over $50,000 needs a security review."),
    ("Redfern Builders", "redfern.example", "Construction", None),
    (
        "Ostrander Manufacturing",
        "ostrander.example",
        "Manufacturing",
        "Family business. Ruth signs, Colin runs the plant.",
    ),
    ("Corwin & Hale Architects", "corwinhale.example", "Architecture", "Pays within a week. Likes short quotes."),
    ("Vantor Energy", "vantor.example", "Energy", "Field crews in three counties."),
    ("Umberline Textiles", "umberline.example", "Manufacturing", None),
    ("Juniper Ridge Clinics", "juniperridge.example", "Healthcare", "Two clinics, with a third opening next year."),
    ("Quillon Software", "quillon.example", "Software", "On a yearly support plan."),
]

# name, job title, organization, status, area code
CONTACTS = [
    ("Priya Raman", "Operations Director", "Larkfield Logistics", "customer", "206"),
    ("Dale Whitcomb", "Depot Manager", "Larkfield Logistics", "customer", "206"),
    ("Keiko Arnett", "Fleet Planner", "Larkfield Logistics", "qualified", "206"),
    ("Nolan Pryce", "Accounts Payable", "Larkfield Logistics", "customer", "253"),
    ("Simone Achebe", "Group Manager", "Pellworth Hotels", "customer", "305"),
    ("Walter Lindqvist", "Front Desk Lead", "Pellworth Hotels", "qualified", "305"),
    ("Dana Corrigan", "Events Manager", "Pellworth Hotels", "lead", "786"),
    ("Hannah Finch", "Owner", "Maple & Finch Bakery", "customer", "503"),
    ("Oscar Maplethorpe", "Head Baker", "Maple & Finch Bakery", "lead", "503"),
    ("Yusuf Demir", "Shop Manager", "Maple & Finch Bakery", "qualified", "971"),
    ("Margaret Ashdown", "Head Teacher", "Thornbury Schools", "customer", "617"),
    ("Ravi Sundaram", "IT Coordinator", "Thornbury Schools", "customer", "617"),
    ("Elise Boudreau", "Librarian", "Thornbury Schools", "lead", "617"),
    ("Grace Okafor", "Purchasing Manager", "Tamarack Foods", "customer", "312"),
    ("Henrik Dahl", "Warehouse Lead", "Tamarack Foods", "customer", "312"),
    ("Paula Nakagawa", "Product Developer", "Tamarack Foods", "qualified", "773"),
    ("Sofia Marchetti", "Practice Manager", "Brightwater Dental", "customer", "415"),
    ("Dr. Neil Farrow", "Dentist", "Brightwater Dental", "qualified", "415"),
    ("Imani Wells", "Reception Lead", "Brightwater Dental", "customer", "628"),
    ("Tomas Reyes", "Head Brewer", "Saltmarsh Brewing", "customer", "207"),
    ("Beth Callahan", "Taproom Manager", "Saltmarsh Brewing", "lead", "207"),
    ("Ansel Moreau", "Delivery Coordinator", "Saltmarsh Brewing", "customer", "207"),
    ("Amir Haddad", "Claims Director", "Wexcombe Insurance", "customer", "860"),
    ("Joanna Fielding", "Head of IT", "Wexcombe Insurance", "customer", "860"),
    ("Curtis Boyle", "Security Analyst", "Wexcombe Insurance", "qualified", "959"),
    ("Nadia Petrov", "Site Manager", "Redfern Builders", "customer", "720"),
    ("Frank Redfern", "Owner", "Redfern Builders", "customer", "720"),
    ("Lucia Ferrante", "Office Manager", "Redfern Builders", "qualified", "303"),
    ("Ruth Ostrander", "Managing Director", "Ostrander Manufacturing", "customer", "414"),
    ("Colin Baird", "Plant Manager", "Ostrander Manufacturing", "qualified", "414"),
    ("Mei Tanaka", "Quality Engineer", "Ostrander Manufacturing", "lead", "262"),
    ("Marcus Hale", "Partner", "Corwin & Hale Architects", "customer", "212"),
    ("Vivian Corwin", "Partner", "Corwin & Hale Architects", "customer", "212"),
    ("Theo Lambert", "Studio Assistant", "Corwin & Hale Architects", "lead", "646"),
    ("Joel Vance", "Field Operations Lead", "Vantor Energy", "customer", "918"),
    ("Carmen Iglesias", "Safety Officer", "Vantor Energy", "qualified", "918"),
    ("Derek Osgood", "Meter Team Lead", "Vantor Energy", "customer", "539"),
    ("Noor Siddiqui", "Sales Manager", "Umberline Textiles", "customer", "828"),
    ("Patrick Umber", "Owner", "Umberline Textiles", "qualified", "828"),
    ("Dr. Lena Osei", "Clinical Director", "Juniper Ridge Clinics", "customer", "505"),
    ("Samir Kapoor", "Records Manager", "Juniper Ridge Clinics", "customer", "505"),
    ("Abigail Thorne", "Clinic Nurse", "Juniper Ridge Clinics", "lead", "505"),
    ("Ingrid Solheim", "Chief of Staff", "Quillon Software", "customer", "512"),
    ("Mateo Vargas", "Support Lead", "Quillon Software", "customer", "512"),
    ("Claire Donnelly", "Finance Manager", "Quillon Software", "qualified", "737"),
    ("Jerome Baptiste", "Owner, Baptiste Catering", None, "lead", "504"),
    ("Wendy Castellano", "Freelance Bookkeeper", None, "lead", "401"),
    ("Arthur Pell", "Consultant", None, "qualified", "802"),
    ("Zoe Hartigan", "Owner, Hartigan Garden Center", None, "lead", "919"),
    ("Leon Fairweather", None, None, "lead", "843"),
]

DEALS = [
    SampleDeal("Warehouse scanners", "Larkfield Logistics", "Priya Raman", "new", 18500, 59, 6),
    SampleDeal("Front desk tablets", "Pellworth Hotels", "Walter Lindqvist", "new", 9200, 45, 8),
    SampleDeal("Store network upgrade", "Maple & Finch Bakery", "Yusuf Demir", "new", 14000, 73, 12),
    SampleDeal("Staff training days", "Thornbury Schools", "Margaret Ashdown", "new", 6800, 80, 15),
    SampleDeal("Recipe database", "Tamarack Foods", "Paula Nakagawa", "new", 27500, 94, 18),
    SampleDeal("Patient booking system", "Brightwater Dental", "Sofia Marchetti", "qualified", 42000, 38, 34, (12,)),
    SampleDeal("Cellar monitoring", "Saltmarsh Brewing", "Tomas Reyes", "qualified", 16400, -11, 52, (36,)),
    SampleDeal("Claims portal", "Wexcombe Insurance", "Amir Haddad", "qualified", 58000, 66, 41, (19,), probability=35),
    SampleDeal("Site safety app", "Redfern Builders", "Nadia Petrov", "qualified", 31000, 52, 23, (4,)),
    SampleDeal(
        "Plant maintenance plan", "Ostrander Manufacturing", "Ruth Ostrander", "proposal", 64000, 31, 58, (40, 9)
    ),
    SampleDeal("Design file storage", "Corwin & Hale Architects", "Marcus Hale", "proposal", 22500, -4, 49, (33, 17)),
    SampleDeal("Field crew phones", "Vantor Energy", "Joel Vance", "proposal", 37800, 24, 37, (22, 8)),
    SampleDeal(
        "Online ordering", "Umberline Textiles", "Noor Siddiqui", "proposal", 29000, 45, 44, (30, 14), probability=40
    ),
    SampleDeal(
        "Clinic records move", "Juniper Ridge Clinics", "Dr. Lena Osei", "negotiation", 72000, 7, 76, (60, 35, 10)
    ),
    SampleDeal(
        "Support plan renewal", "Quillon Software", "Ingrid Solheim", "negotiation", 24000, -15, 63, (55, 38, 24)
    ),
    SampleDeal("Route planning", "Larkfield Logistics", "Priya Raman", "negotiation", 48500, 3, 70, (51, 29, 13)),
    SampleDeal(
        "Room booking upgrade",
        "Pellworth Hotels",
        "Simone Achebe",
        "negotiation",
        39000,
        22,
        47,
        (32, 16, 0),
        probability=80,
    ),
    SampleDeal("Stock control system", "Tamarack Foods", "Grace Okafor", "won", 61000, (0, 1), 64, (50, 31, 12, 0)),
    SampleDeal(
        "Office network refresh", "Wexcombe Insurance", "Joanna Fielding", "won", 46000, (1, 24), 58, (44, 26, 9, 0)
    ),
    SampleDeal("Delivery tracking", "Saltmarsh Brewing", "Ansel Moreau", "won", 31500, (1, 17), 42, (35, 20, 9, 0)),
    SampleDeal("Reception screens", "Brightwater Dental", "Imani Wells", "won", 14500, (1, 5), 25, (18, 11, 6, 0)),
    SampleDeal("Meter reading app", "Vantor Energy", "Derek Osgood", "won", 52000, (2, 21), 66, (48, 30, 14, 0)),
    SampleDeal("Library catalog", "Thornbury Schools", "Ravi Sundaram", "won", 18000, (2, 8), 39, (28, 17, 7, 0)),
    SampleDeal(
        "Production planning", "Ostrander Manufacturing", "Ruth Ostrander", "won", 41000, (3, 23), 55, (41, 25, 10, 0)
    ),
    SampleDeal("Guest Wi-Fi", "Pellworth Hotels", "Simone Achebe", "won", 27000, (3, 10), 33, (24, 13, 5, 0)),
    SampleDeal("Project hub", "Redfern Builders", "Frank Redfern", "won", 35500, (4, 19), 46, (37, 22, 9, 0)),
    SampleDeal("Customer help desk", "Quillon Software", "Mateo Vargas", "won", 44000, (5, 15), 51, (39, 24, 11, 0)),
    SampleDeal("Fleet tablets", "Larkfield Logistics", "Dale Whitcomb", "won", 38000, (6, 25), 48, (36, 21, 8, 0)),
    SampleDeal("Order forms", "Umberline Textiles", "Noor Siddiqui", "won", 19500, (6, 11), 27, (20, 12, 5, 0)),
    SampleDeal("Clinic phones", "Juniper Ridge Clinics", "Samir Kapoor", "won", 26500, (7, 20), 35, (26, 15, 7, 0)),
    SampleDeal(
        "Drawing archive", "Corwin & Hale Architects", "Vivian Corwin", "won", 33000, (8, 16), 43, (33, 19, 8, 0)
    ),
    SampleDeal("Bakery tills", "Maple & Finch Bakery", "Hannah Finch", "won", 17000, (9, 26), 22, (16, 9, 4, 0)),
    SampleDeal("Payroll setup", "Redfern Builders", "Frank Redfern", "won", 24000, (9, 12), 38, (29, 16, 7, 0)),
    SampleDeal("Supplier portal", "Tamarack Foods", "Grace Okafor", "won", 28500, (10, 18), 45, (34, 20, 9, 0)),
    SampleDeal("Laptop rollout", "Quillon Software", "Ingrid Solheim", "won", 21000, (11, 22), 31, (23, 14, 6, 0)),
    SampleDeal(
        "Depot cameras",
        "Larkfield Logistics",
        "Dale Whitcomb",
        "lost",
        45000,
        -33,
        47,
        (30, 15, 0),
        lost_from="proposal",
    ),
    SampleDeal(
        "Loyalty cards", "Maple & Finch Bakery", "Hannah Finch", "lost", 12000, -76, 26, (14, 0), lost_from="qualified"
    ),
    SampleDeal(
        "Machine sensors",
        "Ostrander Manufacturing",
        "Colin Baird",
        "lost",
        36000,
        -131,
        62,
        (45, 28, 12, 0),
        lost_from="negotiation",
    ),
    SampleDeal(
        "School website", "Thornbury Schools", "Margaret Ashdown", "lost", 8500, -195, 19, (0,), lost_from="new"
    ),
    SampleDeal(
        "Sample tracking",
        "Umberline Textiles",
        "Patrick Umber",
        "lost",
        26000,
        -230,
        40,
        (27, 13, 0),
        lost_from="proposal",
    ),
]

DEAL_ACTIVITIES: dict[str, list[Entry]] = {
    "Warehouse scanners": [
        Entry(6, "11:10", "call", "Scanners at the north depot are ten years old and keep dropping out."),
        Entry(4, "09:15", "email", "Asked for delivery dates on the scanners."),
        Entry(2, "13:40", "note", "Two suppliers can deliver in time.", contact=""),
    ],
    "Front desk tablets": [
        Entry(8, "10:05", "email", "Wants guests to check in without queuing."),
        Entry(5, "15:20", "call", "Send Walter the price for eight tablets", due=10),
    ],
    "Store network upgrade": [
        Entry(12, "14:10", "note", "Card machines go down whenever the Wi-Fi does."),
        Entry(9, "09:50", "call", "Yusuf will count the sockets in each shop."),
    ],
    "Staff training days": [
        Entry(15, "16:00", "email", "Interested in two training days next term."),
        Entry(11, "11:30", "call", "Check the training dates once the school calendar is out", due=21),
    ],
    "Recipe database": [
        Entry(18, "10:40", "call", "Recipes live in 300 separate spreadsheets."),
        Entry(13, "14:55", "email", "Sent two examples of how other kitchens do it."),
        Entry(8, "13:15", "note", "Grace has to approve anything over $25,000.", contact="Grace Okafor"),
    ],
    "Patient booking system": [
        Entry(12, "08:30", "call", "Three practices, one diary. Budget is about $40,000."),
        Entry(7, "15:45", "email", "Dr. Farrow wants to see it with his own appointments.", contact="Dr. Neil Farrow"),
        Entry(5, "10:15", "note", "Book the next demo", due=7),
    ],
    "Cellar monitoring": [
        Entry(50, "13:25", "call", "Lost a batch when the cellar warmed up overnight."),
        Entry(21, "16:15", "note", "Trial started with six sensors."),
        Entry(14, "10:30", "call", "Ask whether the cellar sensors passed their trial", due=-7),
    ],
    "Claims portal": [
        Entry(40, "09:30", "call", "Customers post paper forms. Amir wants them online within a year."),
        Entry(19, "14:20", "note", "Met with claims and IT. Both teams are keen.", contact="Joanna Fielding"),
        Entry(6, "11:45", "email", "Confirm who signs off the claims portal", due=6),
        Entry(1, "17:05", "note", "Budget is approved for the new year."),
    ],
    "Site safety app": [
        Entry(22, "07:50", "call", "Safety checks are on paper and often go missing."),
        Entry(10, "12:30", "note", "Walked the Elm Street site with Nadia."),
        Entry(3, "16:20", "email", "Sent screenshots of the daily checklist."),
    ],
    "Plant maintenance plan": [
        Entry(40, "13:00", "note", "Toured the plant and listed 34 machines.", contact="Colin Baird"),
        Entry(20, "09:20", "call", "Colin would like visits outside the night shift.", contact="Colin Baird"),
        Entry(8, "14:00", "call", "Check the plant manager has the proposal", due=3),
        Entry(0, 5.0, "email", "Sent the proposal with three support levels."),
    ],
    "Design file storage": [
        Entry(33, "11:20", "call", "Needs 40 terabytes and a way to share with builders."),
        Entry(17, "16:40", "email", "Sent a quote for the large plan."),
        Entry(9, "10:50", "call", "Send the smaller storage quote", due=-4),
    ],
    "Field crew phones": [
        Entry(22, "13:35", "email", "Sent a list of three rugged phones.", contact="Carmen Iglesias"),
        Entry(7, "15:00", "email", "Call about the number of phones needed", due=0),
        Entry(1, "10:45", "call", "Wants handsets that survive a drop."),
    ],
    "Online ordering": [
        Entry(30, "10:10", "email", "Asked for a copy of their price list."),
        Entry(14, "11:55", "email", "Sent the proposal. Patrick reads it first.", contact="Patrick Umber"),
        Entry(6, "09:40", "note", "Noor thinks the price is high but fair."),
    ],
    "Clinic records move": [
        Entry(75, "09:00", "call", "Two clinics keep separate records. They need one set."),
        Entry(58, "14:15", "note", "Samir showed me the old system. Exports are clean.", contact="Samir Kapoor"),
        Entry(35, "16:30", "email", "Sent the proposal with a weekend cutover."),
        Entry(10, "11:15", "call", "Agree the start date for the records move", due=0),
        Entry(0, 1.0, "call", "Went through the move plan. Happy with the weekend cutover."),
    ],
    "Support plan renewal": [
        Entry(38, "15:35", "call", "Asked for two more named users."),
        Entry(24, "09:45", "email", "Sent the renewal for signature.", contact="Claire Donnelly"),
        Entry(8, "13:50", "call", "Chase the signed renewal", due=-5),
    ],
    "Route planning": [
        Entry(50, "10:35", "note", "Rode along with a driver for a morning.", contact="Keiko Arnett"),
        Entry(29, "14:45", "email", "Sent the proposal, with savings worked out for 60 vans."),
        Entry(13, "16:05", "call", "Wants to pay in two halves."),
        Entry(5, "11:25", "email", "Send the revised route planning contract", due=1),
    ],
    "Room booking upgrade": [
        Entry(31, "09:10", "email", "Sent a summary of what would change at each hotel."),
        Entry(15, "15:50", "call", "Simone took the proposal to the owners."),
        Entry(0, 3.0, "call", "The owners said yes to the price. Contract next."),
    ],
    "Stock control system": [
        Entry(31, "13:10", "email", "Sent the proposal and a plan for the warehouse.", contact="Henrik Dahl"),
        Entry(5, "15:15", "call", "Last question was about training.", done_after=2),
        Entry(0, "16:30", "call", "Signed. Start the week after next."),
    ],
    "Office network refresh": [
        Entry(26, "14:05", "email", "Sent the proposal after the site survey."),
        Entry(1, "11:50", "call", "Security review passed.", contact="Curtis Boyle"),
    ],
    "Delivery tracking": [
        Entry(41, "16:10", "call", "Pubs ring up asking where their beer is."),
        Entry(8, "10:55", "email", "Sent the contract.", done_after=3),
    ],
    "Reception screens": [
        Entry(5, "08:35", "call", "Agreed on three screens, not four."),
    ],
    "Meter reading app": [
        Entry(30, "15:05", "note", "Derek's team tried it for a week and liked it."),
        Entry(2, "10:00", "email", "Sent the final contract."),
    ],
    "Library catalog": [
        Entry(38, "15:30", "call", "The old catalog stops working soon."),
        Entry(6, "09:25", "email", "Sent the quote with the schools discount."),
    ],
    "Production planning": [
        Entry(25, "14:50", "email", "Sent the proposal to Ruth and Colin.", contact="Colin Baird"),
        Entry(3, "16:25", "call", "Ruth agreed to start with one line.", done_after=4),
    ],
    "Guest Wi-Fi": [
        Entry(32, "11:05", "email", "Slow Wi-Fi is the top complaint from guests."),
        Entry(5, "13:45", "call", "Agreed on the price for five hotels."),
    ],
    "Project hub": [
        Entry(45, "07:45", "call", "Plans, photos and invoices are in four places."),
        Entry(9, "12:20", "note", "Showed Frank the hub on his own phone."),
    ],
    "Customer help desk": [
        Entry(50, "10:45", "call", "Support emails get answered twice, or not at all."),
        Entry(11, "14:35", "email", "Sent the contract with a start date."),
    ],
    "Fleet tablets": [
        Entry(47, "08:55", "call", "Wants a tablet in every van."),
        Entry(8, "15:55", "email", "Sent the order form for 60 tablets.", contact="Nolan Pryce"),
    ],
    "Order forms": [
        Entry(26, "13:30", "email", "Needs forms that shops can fill in themselves."),
        Entry(5, "11:35", "call", "Happy with the second version."),
    ],
    "Clinic phones": [
        Entry(34, "09:55", "call", "Calls get lost when they're passed between clinics."),
        Entry(7, "16:35", "email", "Sent the contract.", done_after=5),
    ],
    "Drawing archive": [
        Entry(42, "14:25", "call", "Thirty years of drawings in a basement."),
        Entry(8, "10:20", "note", "Scanned a sample box. Vivian was pleased."),
    ],
    "Bakery tills": [
        Entry(21, "06:50", "call", "Tills freeze on Saturday mornings."),
        Entry(4, "14:40", "email", "Sent the order form for seven tills."),
    ],
    "Payroll setup": [
        Entry(37, "12:05", "call", "Pays 45 people by hand each month.", contact="Lucia Ferrante"),
        Entry(7, "09:05", "email", "Sent the contract."),
    ],
    "Supplier portal": [
        Entry(44, "15:25", "email", "Suppliers send invoices in every format there is."),
        Entry(9, "11:10", "call", "Agreed to start with ten suppliers."),
    ],
    "Laptop rollout": [
        Entry(30, "10:10", "call", "New office is opening with 18 desks."),
        Entry(6, "13:55", "email", "Sent the quote for 18 laptops."),
    ],
    "Depot cameras": [
        Entry(46, "09:40", "call", "Wants cameras at both depots."),
        Entry(1, "15:40", "call", "Chose a local installer. Price was the reason."),
    ],
    "Loyalty cards": [
        Entry(25, "07:30", "note", "Hannah saw a loyalty card at another bakery."),
        Entry(0, "14:15", "email", "Decided to keep paper cards for now."),
    ],
    "Machine sensors": [
        Entry(61, "11:20", "call", "Would like a warning before a machine fails."),
        Entry(1, "10:15", "call", "Put on hold until next year's budget."),
    ],
    "School website": [
        Entry(18, "16:45", "email", "Asked for a rough price for a new website."),
    ],
    "Sample tracking": [
        Entry(39, "14:00", "call", "Fabric samples go missing between the mill and shops."),
        Entry(2, "09:30", "email", "Patrick decided to build something in-house."),
    ],
}

CONTACT_ACTIVITIES = [
    Entry(5, "13:00", "note", "Met at the trade show. Bakes for all four shops.", contact="Oscar Maplethorpe"),
    Entry(6, "10:30", "call", "Share two customer references", contact="Priya Raman", due=-1),
    Entry(3, "14:10", "email", "Asked how other caterers take orders.", contact="Jerome Baptiste"),
    Entry(10, "11:00", "call", "Call Jerome once the busy season is over", contact="Jerome Baptiste", due=14),
    Entry(
        16, "09:20", "note", "Introduced by Claire Donnelly. Does the books for six shops.", contact="Wendy Castellano"
    ),
    Entry(20, "12:45", "call", "Advises two firms that need a new stock system.", contact="Arthur Pell", done_after=6),
    Entry(34, "10:05", "note", "Had coffee. Worth keeping in touch every quarter.", contact="Arthur Pell"),
    Entry(25, "16:50", "email", "Wants to sell plants online.", contact="Zoe Hartigan"),
    Entry(42, "13:05", "call", "Not ready yet. Try again in a few months.", contact="Leon Fairweather"),
    Entry(48, "11:30", "email", "Asked about screens for the events rooms.", contact="Dana Corrigan"),
    Entry(55, "14:20", "note", "Prefers a text message to a call.", contact="Beth Callahan"),
    Entry(61, "09:10", "call", "Introduced myself. New to the quality team.", contact="Mei Tanaka"),
    Entry(68, "10:50", "email", "Sent the guide to digital drawings.", contact="Theo Lambert"),
    Entry(83, "15:00", "call", "Wants to hear about nurse scheduling next year.", contact="Abigail Thorne"),
    Entry(97, "11:15", "note", "Would like reading tablets for the library.", contact="Elise Boudreau"),
    Entry(112, "16:15", "email", "Thanked Grace for the introduction to Paula.", contact="Grace Okafor", done_after=7),
    Entry(140, "09:30", "call", "Yearly catch-up. No problems to report.", contact="Samir Kapoor"),
    Entry(
        168, "13:40", "call", "Likes having every support email in one place.", contact="Mateo Vargas", done_after=10
    ),
    Entry(205, "10:25", "email", "Asked for a copy of the last invoice.", contact="Nolan Pryce"),
    Entry(247, "14:55", "call", "Checked in after the tills went live. All good.", contact="Hannah Finch"),
    Entry(290, "11:45", "note", "Frank would recommend us to other builders.", contact="Frank Redfern"),
    Entry(331, "15:35", "email", "Sent the welcome pack for the support plan.", contact="Ingrid Solheim"),
]

# When stage changes happen during the day, in turn, and how long ago a move made today was.
STAGE_CHANGE_TIMES = ("15:30", "12:10", "14:35", "16:50")
HOURS_SINCE_LATEST_MOVE = 2.5


def closing_date(deal: SampleDeal, today: date) -> date:
    """This month's win is 6 days ago, or on the 1st if that's later."""
    if isinstance(deal.closes, int):
        return today + timedelta(days=deal.closes)
    months_ago, day = deal.closes
    if months_ago == 0:
        return max(today.replace(day=1), today - timedelta(days=6))
    month = today.year * 12 + today.month - 1 - months_ago
    return date(month // 12, month % 12 + 1, day)


def build(now: datetime) -> dict[str, list[dict[str, Any]]]:
    """Every row of every table. `now` is the local time, without a time zone."""
    today = now.date()

    def moment(last_day: date, days: int, at: str | float) -> datetime:
        """`days` before a day, at a time, in UTC. Never later than now."""
        if isinstance(at, str):
            local = min(datetime.combine(last_day - timedelta(days=days), time.fromisoformat(at)), now)
        else:
            local = now - timedelta(days=days, hours=at)
        return local.astimezone(UTC)

    added = moment(today, ADDED_DAYS_AGO, "09:00")
    organization_ids = {name: number for number, (name, *_) in enumerate(ORGANIZATIONS, start=1)}
    contact_ids = {name: number for number, (name, *_) in enumerate(CONTACTS, start=1)}
    web_addresses = {name: address for name, address, *_ in ORGANIZATIONS}

    organizations = [
        {
            "id": organization_ids[name],
            "name": name,
            "website": address,
            "industry": industry,
            "notes": notes,
            "created_at": added,
        }
        for name, address, industry, notes in ORGANIZATIONS
    ]

    contacts = [
        {
            "id": contact_ids[name],
            "name": name,
            "email": f"{'.'.join(name.removeprefix('Dr. ').lower().split())}"
            f"@{web_addresses.get(organization, 'mail.example')}",
            "phone": f"({area_code}) 555-01{contact_ids[name]:02}",
            "job_title": job_title,
            "organization_id": organization_ids.get(organization),
            "status": status,
            "created_at": added,
        }
        for name, job_title, organization, status, area_code in CONTACTS
    ]

    deals: list[dict[str, Any]] = []
    stage_changes: list[dict[str, Any]] = []
    activities: list[dict[str, Any]] = []

    def add_activity(entry: Entry, last_day: date, contact: str | None, deal_id: int | None) -> None:
        happened = moment(last_day, entry.days, entry.at)
        follow_up = None
        if entry.due is not None:
            follow_up = today + timedelta(days=entry.due)
        elif entry.done_after is not None:
            follow_up = min(happened.astimezone().date() + timedelta(days=entry.done_after), today)
        activities.append(
            {
                "type": entry.type,
                "description": entry.text,
                "happened_at": happened,
                "contact_id": contact_ids[contact] if contact else None,
                "deal_id": deal_id,
                "follow_up_date": follow_up,
                "follow_up_done": entry.done_after is not None,
                "created_at": happened,
            }
        )

    places = dict.fromkeys(USUAL_PROBABILITY, 0)
    for deal_id, deal in enumerate(DEALS, start=1):
        closed = deal.stage in CLOSED_STAGES
        close_date = closing_date(deal, today)
        last_day = close_date if closed else today
        places[deal.stage] += 1
        deals.append(
            {
                "id": deal_id,
                "name": deal.name,
                "organization_id": organization_ids[deal.organization],
                "contact_id": contact_ids[deal.contact],
                "stage": deal.stage,
                "value": deal.value,
                "probability": USUAL_PROBABILITY[deal.stage] if deal.probability is None else deal.probability,
                "close_date": close_date,
                "position": places[deal.stage],
                "created_at": moment(last_day, deal.added, "07:00"),
            }
        )

        furthest = deal.lost_from or ("negotiation" if deal.stage == "won" else deal.stage)
        stages = list(OPEN_STAGES[: OPEN_STAGES.index(furthest) + 1]) + ([deal.stage] if closed else [])
        for number, days in enumerate(deal.moves):
            at = STAGE_CHANGE_TIMES[number] if closed or days else HOURS_SINCE_LATEST_MOVE
            stage_changes.append(
                {
                    "deal_id": deal_id,
                    "from_stage": stages[number],
                    "to_stage": stages[number + 1],
                    "changed_at": moment(last_day, days, at),
                }
            )

        for entry in DEAL_ACTIVITIES[deal.name]:
            add_activity(entry, last_day, deal.contact if entry.contact is None else entry.contact, deal_id)

    for entry in CONTACT_ACTIVITIES:
        add_activity(entry, today, entry.contact, None)

    # Numbered in the order they happened, as if they'd been typed in over the year.
    activities.sort(key=lambda activity: activity["happened_at"])
    stage_changes.sort(key=lambda change: change["changed_at"])
    return {
        "organizations": organizations,
        "contacts": contacts,
        "deals": deals,
        "activities": [{"id": number, **row} for number, row in enumerate(activities, start=1)],
        "stage_changes": [{"id": number, **row} for number, row in enumerate(stage_changes, start=1)],
    }
