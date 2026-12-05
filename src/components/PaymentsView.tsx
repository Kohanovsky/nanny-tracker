import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import { useApp } from '../AppContext';
import { dayLabel, durStr, money } from '../lib/calc';
import { ItemList, ItemRow } from './Items';
import { IconBadge, Placeholder, Section } from './ui';

export function PaymentsView() {
  const { data, openModal } = useApp();
  const list = [...data.payments].sort((a, b) => b.date - a.date);

  if (!list.length) return <Placeholder icon={<PaymentsOutlined />}>Виплат ще не було</Placeholder>;

  return (
    <Section>
      <ItemList>
        {list.map((p) => (
          <ItemRow
            key={p.id}
            icon={<IconBadge color="success"><PaymentsOutlined /></IconBadge>}
            title={<b>{dayLabel(p.date)}.{new Date(p.date).getFullYear()}</b>}
            meta={`${durStr(p.minutes || 0)} · робота ${money(p.workAmount || 0)} · витрати ${money(p.expensesAmount || 0)}`}
            amount={money(p.total || 0)}
            onClick={() => openModal({ kind: 'payment', id: p.id })}
          />
        ))}
      </ItemList>
    </Section>
  );
}
