"""add internal flag to objectives

Revision ID: 9c4e1f2a7b11
Revises: 581278e14477
Create Date: 2026-12-18

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '9c4e1f2a7b11'
down_revision: Union[str, None] = '581278e14477'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'objectives',
        sa.Column('internal', sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    with op.batch_alter_table('objectives') as batch_op:
        batch_op.drop_column('internal')
