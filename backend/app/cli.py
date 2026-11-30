"""Admin initialisation. There is no default account: create one explicitly.
   python -m app.cli create-admin --email you@example.com [--name "Your Name"]
   python -m app.cli seed
"""
import argparse
import getpass
import os
import sys
from sqlalchemy import select
from app.core.security import hash_password, validate_password_strength
from app.db import SessionLocal
from app.models import AdminUser


def create_admin(email: str, name: str, role: str):
    password = os.environ.get("ADMIN_PASSWORD") or getpass.getpass("Password (min 12 chars, mixed case + digit): ")
    if not os.environ.get("ADMIN_PASSWORD") and password != getpass.getpass("Repeat password: "):
        sys.exit("Passwords do not match.")
    try:
        validate_password_strength(password)
    except ValueError as e:
        sys.exit(str(e))
    with SessionLocal() as db:
        if db.scalar(select(AdminUser).where(AdminUser.email == email.lower())):
            sys.exit("An account with that email already exists.")
        db.add(AdminUser(email=email.lower(), full_name=name, password_hash=hash_password(password), role=role)); db.commit()
    print(f"Created {role} account for {email}")


def main():
    p = argparse.ArgumentParser(prog="app.cli"); sub = p.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("create-admin"); c.add_argument("--email", required=True); c.add_argument("--name", default=""); c.add_argument("--role", choices=["admin", "editor"], default="admin")
    sub.add_parser("seed")
    a = p.parse_args()
    if a.cmd == "create-admin":
        create_admin(a.email, a.name, a.role)
    else:
        from app.seed import run
        print(run())


if __name__ == "__main__":
    main()
