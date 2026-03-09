/**
 * ThemeToggle.tsx
 *
 * A dropdown menu button in the Header that lets the user switch between three
 * visual themes:
 *
 *   light    — Standard light mode (Sun icon). Applies the "light" class to <html>.
 *   dark     — Standard dark mode (Moon icon). The default / base theme.
 *   midnight — A deeper dark theme with blue tones (Stars icon). An alternative
 *              dark experience for users who prefer higher contrast or a different
 *              colour palette.
 *
 * The active theme is persisted by the useTheme hook (typically to localStorage)
 * so it survives page refreshes. This component is purely presentational — it
 * reads the current theme from the hook and delegates all persistence logic to it.
 *
 * The button's icon updates reactively to reflect the current theme:
 *   light    → Sun
 *   dark     → Moon
 *   midnight → Stars
 * This makes the current state visible at a glance without opening the dropdown.
 *
 * Used in: Header.tsx
 */

import { Moon, Sun, Stars } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme, Theme } from '@/hooks/useTheme';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/**
 * ThemeToggle
 *
 * A ghost icon button that opens a three-option dropdown. Selecting an option
 * calls setTheme from the useTheme hook which applies the appropriate class to
 * <html> and persists the choice.
 *
 * The component has no props — all state comes from the useTheme context/hook.
 */
export const ThemeToggle = () => {
  // useTheme provides the current Theme value and a setter that handles persistence
  const { theme, setTheme } = useTheme();

  /**
   * getIcon
   *
   * Returns the appropriate Lucide icon based on the current theme.
   * This gives users immediate feedback about which theme is active without
   * requiring them to open the dropdown.
   */
  const getIcon = () => {
    switch (theme) {
      case 'light':
        return <Sun className="w-4 h-4" />;
      case 'dark':
        return <Moon className="w-4 h-4" />;
      case 'midnight':
        return <Stars className="w-4 h-4" />;
    }
  };

  return (
    <DropdownMenu>
      {/* Trigger: a ghost button showing the current theme's icon.
          asChild passes the Button's props directly to the trigger element
          without adding an extra wrapper DOM node. */}
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
        >
          {getIcon()}
        </Button>
      </DropdownMenuTrigger>

      {/* Dropdown panel — aligned to the right edge of the trigger */}
      <DropdownMenuContent align="end" className="bg-popover">
        {/* Each item calls setTheme with the corresponding theme key.
            The icon is shown inline with the label for visual clarity. */}
        <DropdownMenuItem onClick={() => setTheme('light')}>
          <Sun className="w-4 h-4 mr-2" />
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}>
          <Moon className="w-4 h-4 mr-2" />
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('midnight')}>
          <Stars className="w-4 h-4 mr-2" />
          Midnight Blue
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
