"""Private owner onboarding and durable, user-scoped creation receipts."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0010_owner_onboarding"
down_revision = "0009_research_feedback"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "businesses",
        sa.Column("is_public", sa.Boolean(), nullable=False, server_default=sa.true()),
        schema="qadam",
    )
    op.alter_column("businesses", "venue_id", nullable=True, schema="qadam")
    op.create_check_constraint(
        op.f("ck_businesses_public_venue"),
        "businesses",
        "NOT is_public OR venue_id IS NOT NULL",
        schema="qadam",
    )
    op.create_table(
        "business_creation_requests",
        sa.Column("created_by", sa.Uuid(), nullable=False),
        sa.Column("key", sa.String(200), nullable=False),
        sa.Column("request_hash", sa.String(64), nullable=False),
        sa.Column("business_id", sa.Uuid(), nullable=False),
        sa.Column("response_json", postgresql.JSONB(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("clock_timestamp()"),
        ),
        sa.PrimaryKeyConstraint("created_by", "key"),
        sa.ForeignKeyConstraint(["business_id"], ["qadam.businesses.id"]),
        schema="qadam",
    )
    op.execute("ALTER TABLE qadam.business_creation_requests ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON qadam.business_creation_requests FROM PUBLIC")
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                REVOKE ALL ON qadam.business_creation_requests FROM anon;
            END IF;
            IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
                REVOKE ALL ON qadam.business_creation_requests FROM authenticated;
            END IF;
        END $$;
    """)


def downgrade():
    # Older releases assume every business is publicly discoverable and has a venue.
    # Fail safely rather than publish or delete newly provisioned private businesses.
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM qadam.businesses WHERE NOT is_public OR venue_id IS NULL) THEN
                RAISE EXCEPTION 'Cannot downgrade while private businesses exist';
            END IF;
        END $$;
    """)
    op.drop_table("business_creation_requests", schema="qadam")
    op.drop_constraint(
        op.f("ck_businesses_public_venue"), "businesses", schema="qadam", type_="check"
    )
    op.alter_column("businesses", "venue_id", nullable=False, schema="qadam")
    op.drop_column("businesses", "is_public", schema="qadam")
