"""Directorio y agenda de proveedores por negocio."""
from alembic import op
import sqlalchemy as sa

revision = "008"
down_revision = "007"


def upgrade():
    op.create_table("proveedores",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nombre", sa.String(), nullable=False),
        sa.Column("contacto", sa.JSON(), nullable=False))
    op.create_table("agenda_proveedores",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("proveedor", sa.Integer(), sa.ForeignKey("proveedores.id"), nullable=False),
        sa.Column("tipo", sa.String(), nullable=False),
        sa.Column("fecha", sa.String(), nullable=False),
        sa.Column("datos", sa.JSON(), nullable=False),
        sa.Column("saldo", sa.Integer(), nullable=False),
        sa.Column("estado", sa.String(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False))


def downgrade():
    raise RuntimeError("Restaura una copia previa para conservar la agenda.")
