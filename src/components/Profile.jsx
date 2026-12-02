import { useState } from 'react';
import { config } from '../config.js';
import { analytics } from '../lib/format.js';
import { GithubIcon, LinkedinIcon, MailIcon } from './Icons.jsx';

export function Profile({ profile, repoCount }) {
  const [imgFailed, setImgFailed] = useState(false);
  const avatar = profile?.avatarUrl || `https://github.com/${config.githubUser}.png`;
  const initials = config.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

  const links = [
    { href: `mailto:${config.email}`, label: 'Email', icon: <MailIcon />, event: 'contato_email' },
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
          {links.map((l) => (
            <a
              key={l.label}
              className="btn"
              href={l.href}
              target={l.href.startsWith('mailto:') ? undefined : '_blank'}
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
    </section>
  );
}
