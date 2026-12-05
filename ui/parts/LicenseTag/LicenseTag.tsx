import { LICENSE_TAGS } from '../../model/fixtures';
import type { License } from '../../model/types';
import './LicenseTag.css';

/** Whether a sound is OK to use in a beat you release, at a glance; hover for what it means. */
export function LicenseTag({ license }: { license?: License }) {
  if (!license) return null;
  const tag = LICENSE_TAGS[license.tier];
  return (
    <span className="cd-lic" data-tier={license.tier} title={tag.note + (license.text ? ` (${license.text})` : '')}>
      {tag.label}
    </span>
  );
}
