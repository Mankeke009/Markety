"""Mantener la unidad histórica de cada movimiento."""
from alembic import op
import sqlalchemy as sa

revision = "009"
down_revision = "008"


def upgrade():
    op.add_column("products", sa.Column("untracked", sa.Boolean(), nullable=False, server_default="0"))
    op.add_column("movements", sa.Column("unit", sa.String(), nullable=False, server_default="unit"))
    op.execute("UPDATE movements SET unit=(SELECT unit FROM products WHERE products.id=movements.product_id)")


def downgrade():
    op.drop_column("products", "untracked")
    op.drop_column("movements", "unit")
