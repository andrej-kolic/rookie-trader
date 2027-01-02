import React, { useRef, useState } from 'react';
import LogoIcon from './assets/idea.svg'; // TODO: report for bad path
import { Link } from '@tanstack/react-router';
import { Lock, LockOpen, QuestionMark } from 'lucide-react';
import { isHistoryMarket } from '@repo/core';
import { Button, IconButton, useDismiss } from '@repo/ui';
import { useOpenPair } from '../../hooks/use-open-pair';
import { SystemStatusContainer } from '../SystemStatusContainer';
import { header, navLink } from './styles';
import { GithubIcon } from './GithubIcon';

const SHORTCUTS: { keys: string[]; action: string }[] = [
  { keys: ['/'], action: 'Open market selector' },
  { keys: ['↑', '↓'], action: 'Move through markets' },
  { keys: ['Enter'], action: 'Select market' },
  { keys: ['Esc'], action: 'Close popup' },
];

// The link of the open page is underlined, whatever comes after `?`.
const linkState = {
  activeOptions: { includeSearch: false },
  activeProps: { className: navLink({ active: true }) },
  inactiveProps: { className: navLink({ active: false }) },
};

interface HeaderProps {
  title: string;
  isAuthenticated?: boolean;
  isLoading?: boolean;
  onLogout?: () => void;
  onLoginClick?: () => void;
}

export function Header({
  title,
  isAuthenticated,
  isLoading,
  onLogout,
  onLoginClick,
}: HeaderProps): React.ReactNode {
  const [menuOpen, setMenuOpen] = useState(false);
  const authRef = useRef<HTMLDivElement>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpRef = useRef<HTMLDivElement>(null);
  const pair = useOpenPair();
  const s = header();

  useDismiss(menuOpen, [authRef], () => {
    setMenuOpen(false);
  });

  useDismiss(helpOpen, [helpRef], () => {
    setHelpOpen(false);
  });

  const handleClick: React.MouseEventHandler<HTMLHeadingElement> = (_event) => {
    window.location.href = '/';
  };

  return (
    <div className={s.root()}>
      <div className={s.start()}>
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the nav links beside it work from the keyboard */}
        <div className={s.brand()} onClick={handleClick}>
          <img className={s.logo()} alt="Logo" src={LogoIcon} />
          <div className={s.title()}>{title}</div>
        </div>
        <nav className={s.nav()} aria-label="Pages">
          <Link to="/$pair" params={{ pair }} {...linkState}>
            Trade
          </Link>
          <Link
            to="/history"
            search={isHistoryMarket(pair) ? { market: pair } : {}}
            {...linkState}
          >
            History
          </Link>
        </nav>
      </div>

      <SystemStatusContainer />

      <div className={s.actions()}>
        {!isAuthenticated && (
          <IconButton title="Connect to Kraken" onClick={onLoginClick}>
            <LockOpen />
          </IconButton>
        )}
        {isAuthenticated && (
          <div className={s.auth()} ref={authRef}>
            <IconButton
              dot="success"
              title="Connected to Kraken — click to disconnect"
              onClick={() => {
                setMenuOpen((o) => !o);
              }}
              aria-haspopup="true"
              aria-expanded={menuOpen}
            >
              <Lock />
            </IconButton>
            {menuOpen && (
              <div className={s.menu()}>
                <p className={s.menuLabel()}>✓ Connected to Kraken</p>
                <Button
                  variant="destructive"
                  size="sm"
                  className={s.disconnect()}
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout?.();
                  }}
                  disabled={isLoading}
                >
                  {isLoading ? 'Disconnecting…' : 'Disconnect'}
                </Button>
              </div>
            )}
          </div>
        )}

        <div className={s.help()} ref={helpRef}>
          <IconButton
            title="Keyboard shortcuts"
            onClick={() => {
              setHelpOpen((o) => !o);
            }}
            aria-haspopup="true"
            aria-expanded={helpOpen}
          >
            <QuestionMark strokeWidth={2.5} />
          </IconButton>
          {helpOpen && (
            <div className={s.menu()}>
              <h2 className={s.menuTitle()}>Keyboard shortcuts</h2>
              <dl className={s.shortcuts()}>
                {SHORTCUTS.map(({ keys, action }) => (
                  <div key={action} className={s.shortcut()}>
                    <dt>{action}</dt>
                    <dd className={s.keys()}>
                      {keys.map((key) => (
                        <kbd key={key} className={s.key()}>
                          {key}
                        </kbd>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        <a
          href="https://github.com/andrej-kolic/rookie-trader"
          target="_blank"
          rel="noopener noreferrer"
          title="https://github.com/andrej-kolic/rookie-trader"
          aria-label="GitHub"
        >
          <GithubIcon className={s.github()} />
        </a>
      </div>
    </div>
  );
}
