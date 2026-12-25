import { useState } from 'react';
import { BLOCKS, CHAPTERS } from '../../../shared/cms/blocks';
import { normalizeBlocks, normalizeSections } from '../../../shared/cms/entries';
import { SECTIONS } from '../../../shared/cms/sections';
import Icon from '../../components/Icon';
import { SearchInput, Segmented } from '../ui/basics';
import Dialog from '../ui/Dialog';

const matches = (query, ...texts) => texts.join(' ').toLowerCase().includes(query.trim().toLowerCase());
const None = ({ query }) => <p className="py-8 text-center text-soft">Nothing matches “{query}”.</p>;

export const SectionPicker = ({ open, onClose, onPick }) => {
  const [query, setQuery] = useState('');
  const add = (type, variant) => onPick(normalizeSections([{ type, variant }]));
  const found = Object.entries(SECTIONS).filter(([, section]) => matches(query, section.label, section.description, ...Object.values(section.variants ?? {})));
  return (
    <Dialog open={open} onClose={onClose} title="Add a section" size="lg">
      <SearchInput value={query} onChange={setQuery} label="Search sections" />
      {found.length === 0 && <None query={query} />}
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {found.map(([type, section]) => (
          <li key={type} className="flex flex-col rounded-xl bg-canvas p-4">
            <h3 className="flex items-center gap-2"><Icon name={section.icon} /> {section.label}</h3>
            <p className="mt-0.5 mb-3 text-soft">{section.description}</p>
            <div className="mt-auto flex flex-wrap gap-1.5">
              {Object.entries(section.variants ?? { '': 'Add' }).map(([variant, label]) => (
                <button key={variant} type="button" className="btn btn-secondary btn-sm" onClick={() => add(type, variant)} aria-label={`Add ${section.label}${section.variants ? `: ${label}` : ''}`}>
                  <Icon name="plus" /> {label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Dialog>
  );
};

const BLOCK_GROUPS = [...new Set(Object.values(BLOCKS).map((block) => block.group))];

export const BlockPicker = ({ open, onClose, onPick }) => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('chapters');
  const chapters = CHAPTERS.filter((chapter) => matches(query, chapter.title));
  const blocks = Object.entries(BLOCKS).filter(([, block]) => matches(query, block.label, block.description ?? '', block.group));
  return (
    <Dialog open={open} onClose={onClose} title="Add to the case study" size="lg">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented name="picker-mode" legend="What to add" hideLegend value={mode} onChange={setMode} options={[{ value: 'chapters', label: 'Chapters' }, { value: 'blocks', label: 'Single blocks' }]} />
        <SearchInput value={query} onChange={setQuery} label={mode === 'chapters' ? 'Search chapters' : 'Search blocks'} />
      </div>
      {mode === 'chapters' ? (
        <>
          <p className="mt-4 text-soft">A chapter adds a heading and matching blocks with example text to replace. Add only the ones this project needs.</p>
          {chapters.length === 0 && <None query={query} />}
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {chapters.map((chapter) => (
              <li key={chapter.title}>
                <button type="button" className="h-full min-h-14 w-full rounded-xl bg-canvas px-4 py-3 text-left hover:bg-blue" onClick={() => onPick(normalizeBlocks(chapter.blocks))}>
                  <span className="block font-semibold">{chapter.title}</span>
                  <span className="block text-sm text-soft">{chapter.blocks.map((block) => BLOCKS[block.type].label).join(', ')}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {blocks.length === 0 && <None query={query} />}
          {BLOCK_GROUPS.map((group) => {
            const items = blocks.filter(([, block]) => block.group === group);
            return items.length > 0 && (
              <section key={group} className="mt-5">
                <h3>{group}</h3>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map(([type, block]) => (
                    <li key={type}>
                      <button type="button" className="flex h-full min-h-14 w-full items-start gap-3 rounded-xl bg-canvas px-4 py-3 text-left hover:bg-blue" onClick={() => onPick(normalizeBlocks([{ type }]))} aria-label={`Add ${block.label}`}>
                        <Icon name={block.icon} className="mt-0.5" />
                        <span>
                          <span className="block font-semibold">{block.label}</span>
                          {block.description && <span className="block text-sm text-soft">{block.description}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}
    </Dialog>
  );
};
