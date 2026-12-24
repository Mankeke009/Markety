"""Categoría opcional para productos nuevos y existentes."""
from alembic import op
import sqlalchemy as sa

revision = "005"
down_revision = "004"


def upgrade():
    op.add_column("products", sa.Column("category", sa.String(50), nullable=True))


def downgrade():
    raise RuntimeError("Restaura una copia anterior para no perder las categorías.")
