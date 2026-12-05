import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import dayjs, { type Dayjs } from 'dayjs';

// Поля дати на MUI X замість системних <input type="datetime-local">:
// системний календар браузера не стилізується і на різних телефонах виглядає по-різному.
// Значення лишаються рядками в тому ж форматі, що й у <input> ('YYYY-MM-DDTHH:mm' / 'YYYY-MM-DD'),
// тож решта коду (toInputDT / fromInputDT) не змінюється.

const DT = 'YYYY-MM-DDTHH:mm';
const D = 'YYYY-MM-DD';

const toValue = (v: string) => (v ? dayjs(v) : null);
const fromValue = (v: Dayjs | null, fmt: string) => (v && v.isValid() ? v.format(fmt) : '');

/** Дата й час. clearable — можна очистити (наприклад, «Пішла» для зміни, що триває) */
export function DateTimeInput({ label, value, onChange, required, disabled, clearable, helperText, maxMs }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  helperText?: string;
  /** Найпізніший дозволений момент, мс */
  maxMs?: number;
}) {
  return (
    <DateTimePicker
      label={label}
      value={toValue(value)}
      onChange={(v) => onChange(fromValue(v, DT))}
      disabled={disabled}
      ampm={false}
      format="DD.MM.YYYY  HH:mm"
      timeSteps={{ minutes: 1 }}
      maxDateTime={maxMs != null ? dayjs(maxMs) : undefined}
      slotProps={{
        textField: { fullWidth: true, margin: 'dense', required, helperText },
        field: { clearable },
        actionBar: { actions: clearable ? ['clear', 'cancel', 'accept'] : ['cancel', 'accept'] },
        toolbar: { toolbarFormat: 'D MMMM' },
      }}
    />
  );
}

/** Лише дата */
export function DateInput({ label, value, onChange, required, disabled, maxMs }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
  maxMs?: number;
}) {
  return (
    <DatePicker
      label={label}
      value={toValue(value)}
      onChange={(v) => onChange(fromValue(v, D))}
      disabled={disabled}
      format="DD.MM.YYYY"
      maxDate={maxMs != null ? dayjs(maxMs) : undefined}
      slotProps={{
        textField: { fullWidth: true, margin: 'dense', required },
        actionBar: { actions: ['cancel', 'accept'] },
        toolbar: { toolbarFormat: 'D MMMM' },
      }}
    />
  );
}
