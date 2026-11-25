import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { forwardRef, useEffect, useState, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import './select.css';

export const Select = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;
export const SelectLabel = SelectPrimitive.Label;

function useSelectTheme(): 'dark' | 'light' {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (
    typeof document !== 'undefined'
      && document.querySelector('.tradeconnect-layout')?.getAttribute('data-theme') === 'light'
      ? 'light'
      : 'dark'
  ));

  useEffect(() => {
    const appShell = document.querySelector('.tradeconnect-layout');
    if (!appShell) return;

    const syncTheme = () => {
      setTheme(appShell.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    };
    const observer = new MutationObserver(syncTheme);
    observer.observe(appShell, { attributes: true, attributeFilter: ['data-theme'] });
    syncTheme();

    return () => observer.disconnect();
  }, []);

  return theme;
}

export const SelectTrigger = forwardRef<
  ElementRef<typeof SelectPrimitive.Trigger>,
  ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className = '', children, ...props }, ref) => (
  <SelectPrimitive.Trigger ref={ref} className={`tc-select-trigger ${className}`} {...props}>
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="tc-select-chevron" aria-hidden="true" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

export const SelectContent = forwardRef<
  ElementRef<typeof SelectPrimitive.Content>,
  ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className = '', children, ...props }, ref) => {
  const theme = useSelectTheme();
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        className={`tc-select-content ${className}`}
        data-theme={theme}
        position="popper"
        sideOffset={5}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="tc-select-scroll-button">
          <ChevronUp aria-hidden="true" size={14} />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="tc-select-viewport">{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="tc-select-scroll-button">
          <ChevronDown aria-hidden="true" size={14} />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
});
SelectContent.displayName = SelectPrimitive.Content.displayName;

export const SelectItem = forwardRef<
  ElementRef<typeof SelectPrimitive.Item>,
  ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className = '', children, ...props }, ref) => (
  <SelectPrimitive.Item ref={ref} className={`tc-select-item ${className}`} {...props}>
    <span className="tc-select-item-indicator">
      <SelectPrimitive.ItemIndicator><Check aria-hidden="true" size={14} /></SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

export const SelectSeparator = SelectPrimitive.Separator;
