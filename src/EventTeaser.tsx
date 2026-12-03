import Link from 'next/link';
import { Icon } from './Icons';
import Photo from './Photo';
import { kampala2026, kampalaPhotos } from './events';

export default function EventTeaser() {
  return (
    <section
      className="event-teaser container section-space"
      aria-labelledby="event-teaser-title"
    >
      <div className="event-teaser-photos">
        <Photo
          photo={kampalaPhotos.table}
          sizes="(max-width: 900px) 70vw, 34vw"
          className="event-photo event-teaser-main"
        />
        <Photo
          photo={kampalaPhotos.joy}
          sizes="(max-width: 900px) 40vw, 18vw"
          className="event-photo event-teaser-accent"
        />
      </div>
      <div className="event-teaser-copy">
        <span className="eyebrow">
          <span className="status-dot" /> COMMUNITY
        </span>
        <h2 id="event-teaser-title">
          Built <span className="serif-word">in the open.</span>
        </h2>
        <p>
          Developers, researchers and field teams build ODE together. Join the
          forum, contribute on GitHub, or come to a Community Day, like{' '}
          {kampala2026.name} in Kampala.
        </p>
        <Link className="inline-link" href={kampala2026.href}>
          See how the day went{' '}
          <Icon name="arrow" size="var(--icon-size-site-17)" />
        </Link>
      </div>
    </section>
  );
}
