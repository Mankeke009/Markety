from alembic import op
import sqlalchemy as sa

revision = "004"
down_revision = "003"


def upgrade():
    op.add_column("products", sa.Column("unit", sa.String(), nullable=False, server_default="unit"))


def downgrade():
    raise RuntimeError("Restaura una copia anterior para no reinterpretar gramos como unidades.")
