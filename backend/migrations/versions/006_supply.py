"""Límites, documentos de inventario y existencias con vencimiento."""
from alembic import op
import sqlalchemy as sa

revision = "006"
down_revision = "005"


def upgrade():
    op.add_column("products", sa.Column("maximum", sa.Integer(), nullable=False, server_default="20"))
    op.execute("UPDATE products SET maximum = max(minimum, CASE WHEN unit='kg' THEN 20000 ELSE 20 END)")
    op.create_table("stock_records",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("token", sa.String(), unique=True, nullable=False),
        sa.Column("actor", sa.String(), nullable=False),
        sa.Column("created", sa.String(), nullable=False),
        sa.Column("data", sa.JSON(), nullable=False))
    op.create_table("dated_stock",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=False),
        sa.Column("expires", sa.String(), nullable=False),
        sa.Column("remaining", sa.Integer(), nullable=False))
    op.create_index("ix_dated_stock_product_id", "dated_stock", ["product_id"])


def downgrade():
    raise RuntimeError("Restaura una copia anterior para conservar el historial de recepción.")
