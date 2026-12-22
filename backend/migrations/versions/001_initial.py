from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None


def upgrade():
    op.create_table("business", sa.Column("id", sa.Integer, primary_key=True),
                    sa.Column("settings", sa.JSON, nullable=False))
    op.create_table("users", sa.Column("id", sa.Integer, primary_key=True),
                    sa.Column("username", sa.String, nullable=False, unique=True),
                    sa.Column("password_hash", sa.String, nullable=False),
                    sa.Column("role", sa.String, nullable=False))


def downgrade():
    op.drop_table("users")
    op.drop_table("business")
