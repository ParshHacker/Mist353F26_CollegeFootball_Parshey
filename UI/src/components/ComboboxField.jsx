import { useId, useMemo } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { CheckIcon, ChevronDownIcon, XIcon } from './Icons.jsx';
import './ComboboxField.css';

// A labeled, type-to-filter picker (Base UI Combobox) for long lists such as teams or stadiums.
//   items: flat  [{ value, label, description? }]
//      or grouped [{ value: 'SEC', items: [{ value, label, description? }] }]
//   value: the selected item's value (an id) or null; onChange receives the id or null.
export default function ComboboxField({
  label,
  items,
  value,
  onChange,
  placeholder = 'Type to search',
  emptyText = 'No matches.',
  disabled = false,
  hideLabel = false,
}) {
  const id = useId();
  const grouped = items.length > 0 && Array.isArray(items[0].items);
  const flatItems = useMemo(
    () => (grouped ? items.flatMap((group) => group.items) : items),
    [items, grouped],
  );
  const selectedItem = useMemo(
    () => flatItems.find((item) => item.value === value) ?? null,
    [flatItems, value],
  );

  return (
    <Combobox.Root
      items={items}
      value={selectedItem}
      onValueChange={(item) => onChange(item ? item.value : null)}
      isItemEqualToValue={(a, b) => a?.value === b?.value}
      disabled={disabled}
      autoHighlight
    >
      <div className="field">
        <label htmlFor={id} className={hideLabel ? 'visually-hidden' : 'field-label'}>
          {label}
        </label>
        <Combobox.InputGroup className="combo-group-input">
          <Combobox.Input id={id} placeholder={placeholder} className="input combo-input" />
          <div className="combo-actions">
            <Combobox.Clear className="combo-icon-button" aria-label={`Clear ${label}`}>
              <XIcon />
            </Combobox.Clear>
            <Combobox.Trigger className="combo-icon-button" aria-label={`Show ${label} options`}>
              <ChevronDownIcon />
            </Combobox.Trigger>
          </div>
        </Combobox.InputGroup>
      </div>

      <Combobox.Portal>
        <Combobox.Positioner className="combo-positioner" sideOffset={6}>
          <Combobox.Popup className="combo-popup">
            <Combobox.Empty>
              <div className="combo-empty">{emptyText}</div>
            </Combobox.Empty>
            <Combobox.List className="combo-list">
              {grouped
                ? (group) => (
                    <Combobox.Group key={group.value} items={group.items} className="combo-group">
                      <Combobox.GroupLabel className="combo-group-label">{group.value}</Combobox.GroupLabel>
                      <Combobox.Collection>
                        {(item) => <ComboboxOption key={item.value} item={item} />}
                      </Combobox.Collection>
                    </Combobox.Group>
                  )
                : (item) => <ComboboxOption key={item.value} item={item} />}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}

function ComboboxOption({ item }) {
  return (
    <Combobox.Item value={item} className="combo-item">
      <Combobox.ItemIndicator className="combo-item-indicator">
        <CheckIcon />
      </Combobox.ItemIndicator>
      <span className="combo-item-text">
        <span className="combo-item-label">{item.label}</span>
        {item.description && <span className="combo-item-description">{item.description}</span>}
      </span>
    </Combobox.Item>
  );
}

// Teams grouped by conference, for <ComboboxField items={...} />
export function teamComboboxItems(teams, { excludeTeamId } = {}) {
  const byConference = new Map();
  for (const team of teams) {
    if (team.TeamID === excludeTeamId) continue;
    if (!byConference.has(team.ConferenceName)) byConference.set(team.ConferenceName, []);
    byConference.get(team.ConferenceName).push({
      value: team.TeamID,
      label: team.UniversityName,
      description: team.TeamName,
    });
  }
  return [...byConference.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([conference, items]) => ({
      value: conference,
      items: items.sort((a, b) => a.label.localeCompare(b.label)),
    }));
}
