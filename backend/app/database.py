import os
from pathlib import Path

from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "").strip()
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()

if not SUPABASE_URL:
    raise ValueError("SUPABASE_URL is not set in the environment or .env file.")
if not SUPABASE_URL.startswith(("https://", "http://")):
    raise ValueError("SUPABASE_URL must be a valid HTTP(S) Supabase project URL.")
if not SUPABASE_SERVICE_ROLE_KEY:
    raise ValueError("SUPABASE_SERVICE_ROLE_KEY is not set in the environment or .env file.")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)


def get_supabase() -> Client:
    """Return the shared Supabase client (service role, backend-only)."""
    return supabase


def get_db() -> Client:
    """Alias for get_supabase() to keep dependency naming consistent across routers."""
    return supabase


def check_db_connection() -> bool:
    """Verify live connectivity to Supabase PostgREST API."""
    supabase.table("departments").select("dept_id").limit(1).execute()
    return True
