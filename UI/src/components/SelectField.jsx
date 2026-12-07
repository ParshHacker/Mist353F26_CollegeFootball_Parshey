import { Select } from '@base-ui/react/select';
import { CheckIcon, ChevronDownIcon } from './Icons.jsx';
import './SelectField.css';

// A labeled dropdown (Base UI Select) for short lists. items: [{ value, label }]
export default function SelectField({ label, items, value, onChange, hideLabel = false }) {
  return (
    <Select.Root items={items} value={value} onValueChange={onChange}>
      <div className="field">
        <Select.Label className={hideLabel ? 'visually-hidden' : 'field-label'}>{label}</Select.Label>
        <Select.Trigger className="select-trigger">
          <Select.Value className="select-value" />
          <Select.Icon className="select-icon">
            <ChevronDownIcon />
          </Select.Icon>
        </Select.Trigger>
      </div>
      <Select.Portal>
        <Select.Positioner className="select-positioner" sideOffset={6} alignItemWithTrigger={false}>
          <Select.Popup className="select-popup">
            <Select.List className="select-list">
              {items.map((item) => (
                <Select.Item key={String(item.value)} value={item.value} className="select-item">
                  <Select.ItemIndicator className="select-item-indicator">
                    <CheckIcon />
                  </Select.ItemIndicator>
                  <Select.ItemText className="select-item-text">{item.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
