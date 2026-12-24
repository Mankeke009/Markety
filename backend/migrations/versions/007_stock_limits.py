"""Límites generales de inventario por negocio."""
from alembic import op
import sqlalchemy as sa

revision = "007"
down_revision = "006"


def upgrade():
    op.add_column("business", sa.Column("stock_min", sa.Integer(), nullable=False, server_default="3"))
    op.add_column("business", sa.Column("stock_max", sa.Integer(), nullable=False, server_default="20"))


def downgrade():
    raise RuntimeError("Restaura una copia anterior para recuperar la configuración previa.")
