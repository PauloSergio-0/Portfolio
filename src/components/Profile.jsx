import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { config } from '../config.js';
import { analytics } from '../lib/format.js';
import { CheckIcon, GithubIcon, LinkedinIcon, MailIcon } from './Icons.jsx';

/** Copia texto; usa execCommand como reserva (navegadores antigos ou página sem HTTPS). */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export function Profile({ profile, repoCount }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const copyEmail = async () => {
    const ok = await copyText(config.email);
    setToast(ok ? { ok, text: 'E-mail copiado' } : { ok, text: config.email });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ok ? 2200 : 5000);
    analytics('contato_email', { event_category: 'contato', event_label: ok ? 'copiado' : 'falha_copia' });
  };
  const avatar = profile?.avatarUrl || `https://github.com/${config.githubUser}.png`;
  const initials = config.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

  const links = [
    { href: config.linkedin, label: 'LinkedIn', icon: <LinkedinIcon />, event: 'contato_linkedin' },
    {
      href: profile?.htmlUrl || `https://github.com/${config.githubUser}`,
      label: 'GitHub',
      icon: <GithubIcon />,
      event: 'contato_github',
    },
  ];

  return (
    <section className="profile glass">
      <div className="avatar-wrap">
        {imgFailed ? (
          <div className="avatar avatar-fallback">{initials}</div>
        ) : (
          <img className="avatar" src={avatar} alt={`Foto de ${config.name}`} onError={() => setImgFailed(true)} />
        )}
        <span className="avatar-status" title="Disponível para novos projetos" />
      </div>

      <div className="profile-info">
        <p className="eyebrow">Portfólio · Blog de projetos</p>
        <h1>{config.name}</h1>
        <p className="role">{config.role}</p>
        <p className="bio">{profile?.bio || config.bio}</p>

        <div className="profile-actions">
          <button className="btn" type="button" onClick={copyEmail} title={`Copiar ${config.email}`}>
            <MailIcon />
            <span>Email</span>
          </button>
          {links.map((l) => (
            <a
              key={l.label}
              className="btn"
              href={l.href}
              target="_blank"
              rel="noreferrer"
              onClick={() => analytics(l.event, { event_category: 'contato' })}
            >
              {l.icon}
              <span>{l.label}</span>
            </a>
          ))}
        </div>
      </div>

      <dl className="profile-stats">
        <div>
          <dt>Projetos</dt>
          <dd>{repoCount}</dd>
        </div>
        {profile?.followers != null && (
          <div>
            <dt>Seguidores</dt>
            <dd>{profile.followers}</dd>
          </div>
        )}
      </dl>

      {createPortal(
        <div
          className={`toast glass ${toast ? 'show' : ''} ${toast && !toast.ok ? 'toast-error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast && (
            <>
              {toast.ok ? <CheckIcon /> : <MailIcon />}
              <span>{toast.text}</span>
            </>
          )}
        </div>,
        document.body,
      )}
    </section>
  );
}
