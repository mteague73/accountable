"""Puts the API together."""

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware

from accountable.routes import activities, contacts, dashboard, deals, organizations
from accountable.routes.common import Invalid, NotFound, Refused
from accountable.schemas import plain_errors

# There's no sign-in, so only this computer may ask. Another website could point its own name at this
# computer, and checking the name that was asked for stops that.
THIS_COMPUTER = ["localhost", "127.0.0.1"]

app = FastAPI(title="Accountable", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=THIS_COMPUTER, www_redirect=False)

api = APIRouter(prefix="/api")
for part in (organizations, contacts, deals, activities, dashboard):
    api.include_router(part.router)
app.include_router(api)


@app.exception_handler(NotFound)
def not_found(_request: Request, error: NotFound) -> JSONResponse:
    return JSONResponse({"message": error.message}, status_code=404)


@app.exception_handler(Refused)
def refused(_request: Request, error: Refused) -> JSONResponse:
    return JSONResponse(error.content, status_code=409)


@app.exception_handler(Invalid)
def invalid(_request: Request, error: Invalid) -> JSONResponse:
    return JSONResponse({"errors": error.errors}, status_code=422)


@app.exception_handler(RequestValidationError)
def not_understood(_request: Request, error: RequestValidationError) -> JSONResponse:
    return JSONResponse({"errors": plain_errors(error.errors())}, status_code=422)
