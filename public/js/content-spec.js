// Shared by the admin dashboard and the on-page editor.

// How each field is used, per kind
export const HINTS = {
  feature: 'Tag = filter chip (Security, UI/UX…).',
  module: 'Title + short description.',
  changelog: 'Tag = version (v1.2). Description = what changed.',
  wireframe: 'Image URL = /assets/wireframes/file.svg. Tag = Low-fi, Mobile, User flow or High-fi. Description = UX note.',
  figma: 'Link URL = Figma share link. The first one is embedded on the page.',
  project: 'Description: lines starting with "- " become bullets. Tag = tech chips, comma-separated. Link = live site, second link = source code. The FIRST project in the order is the big featured card.',
  experience: 'Title = role. Tag = dates. Description = one "- " bullet per line.',
  skill: 'Title = group name. Description = skills, comma-separated.',
  education: 'Title = degree. Description = school. Tag = dates.',
  certification: 'Title = certificate. Description = issuer. Tag = date.',
};

export const KIND_LABELS = {
  feature: 'feature', module: 'module', changelog: 'changelog entry', wireframe: 'wireframe', figma: 'Figma link',
  project: 'project', experience: 'role', skill: 'skill group', education: 'education entry', certification: 'certification',
};

// type: bool | text | area | url | email. Saved values override these defaults.
export const SETTINGS_FORM = [
  ['Availability', [
    ['open_to_work', 'bool', 'Open to full-time roles', 'Shows the green pill in the hero and contact section.'],
    ['work_label', 'text', 'Full-time pill text'],
    ['open_to_freelance', 'bool', 'Open to freelance', 'Shows the gold pill and the "Start a freelance project" button.'],
    ['freelance_label', 'text', 'Freelance pill text'],
    ['gig_title', 'text', 'Fiverr gig title', 'Shown in the freelance card in Contact.'],
    ['gig_price', 'text', 'Gig price', 'For example: From $80'],
    ['gig_url', 'url', 'Fiverr gig URL', 'Leave empty to hide the gig card and button.'],
  ]],
  ['Philippines (local clients)', [
    ['ph_enabled', 'bool', 'Show Philippines pricing', 'Adds the Philippines / International switch. PH visitors see it by default (based on their time zone).'],
    ['facebook_name', 'text', 'Facebook name'],
    ['facebook_url', 'url', 'Facebook profile link', 'Paste your profile link. Leave it empty to hide the Facebook buttons.'],
    ['ph_note', 'area', 'Note for PH clients'],
    ['ph_packages', 'area', 'Packages', 'One per line: Name | Price | Detail · Detail'],
    ['ph_perks', 'area', 'Perks', 'One per line.'],
    ['ph_maintenance', 'text', 'Maintenance price'],
    ['intl_note', 'area', 'Note for international clients'],
  ]],
  ['Seasonal', [
    ['christmas_theme', 'bool', 'Christmas theme', 'Snow, lights, trees, a Santa greeting, elves and reindeer. Only shows December 1–25 (PH time), then switches itself off.'],
    ['christmas_message', 'text', 'Santa’s greeting'],
  ]],
  ['Hero', [
    ['hero_eyebrow', 'text', 'Eyebrow'],
    ['hero_title', 'area', 'Title', 'New line = line break.'],
    ['hero_lead', 'area', 'Intro paragraph'],
    ['location', 'text', 'Location'],
    ['work_hours', 'text', 'Work hours line'],
  ]],
  ['About', [
    ['about_title', 'text', 'Heading'],
    ['about_body', 'area', 'Body', 'Blank line = new paragraph.'],
    ['stats', 'area', 'Stats', 'One per line: value | label'],
  ]],
  ['Experience', [['experience_heading', 'text', 'Company heading', 'Text after the first " · " is shown muted. Roles are under Content → Experience.']]],
  ['Nexus Reforged case study', [
    ['nexus_intro', 'area', 'Intro'],
    ['nexus_role', 'text', 'Your role'],
    ['nexus_stack', 'text', 'Tech stack', 'Comma-separated.'],
    ['nexus_live_url', 'url', 'Live site URL'],
    ['nexus_repo_url', 'url', 'Repository URL'],
    ['nexus_repo_private', 'bool', 'Repository is private', 'Shows the Private badge and the private-repo note.'],
  ]],
  ['Design', [['ux_notes', 'area', 'UX notes', 'One per line. "Label: text" makes the label bold.']]],
  ['Contact', [
    ['contact_title', 'text', 'Heading'],
    ['contact_body', 'text', 'Line under the heading'],
    ['contact_email', 'email', 'Email'],
    ['github_url', 'url', 'GitHub URL'],
  ]],
];

// key -> { type, label, help }
export const SETTING_SPEC = Object.fromEntries(
  SETTINGS_FORM.flatMap(([, fields]) => fields.map(([key, type, label, help]) => [key, { type, label, help }]))
);
