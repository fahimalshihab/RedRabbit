"""preserve passed objective ids on progress

Revision ID: b7c1d2e3f4a5
Revises: 9c4e1f2a7b11
Create Date: 2026-12-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b7c1d2e3f4a5'
down_revision: Union[str, None] = '9c4e1f2a7b11'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'progress',
        sa.Column(
            'passed_objective_ids',
            sa.JSON(),
            nullable=False,
            server_default=sa.text("'[]'"),
        ),
    )


def downgrade() -> None:
    with op.batch_alter_table('progress') as batch_op:
        batch_op.drop_column('passed_objective_ids')
