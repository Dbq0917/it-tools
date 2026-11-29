import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import Fuse from 'fuse.js';
import { useFuzzySearch } from './fuzzySearch';

vi.mock('fuse.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fuse.js')>();
  const ActualFuse = actual.default;

  return {
    default: vi.fn((...args: ConstructorParameters<typeof Fuse>) => new ActualFuse(...args)),
  };
});

describe('useFuzzySearch', () => {
  beforeEach(() => {
    vi.mocked(Fuse).mockClear();
  });

  it('searches through the provided data', () => {
    const search = ref('');
    const data = ref([
      { name: 'Token generator' },
      { name: 'Deploy something' },
    ]);

    const { searchResult } = useFuzzySearch({
      search,
      data,
      options: { keys: ['name'] },
    });

    search.value = 'deploy';

    expect(searchResult.value).to.have.length(1);
    expect(searchResult.value[0]).to.deep.equal({ name: 'Deploy something' });
  });

  it('rebuilds the search index when the data changes', () => {
    const search = ref('deploy');
    const data = ref([
      { name: '部署工具' },
    ]);

    const { searchResult } = useFuzzySearch({
      search,
      data,
      options: { keys: ['name'] },
    });

    expect(searchResult.value).to.have.length(0);

    data.value = [{ name: 'Deploy tool' }];

    expect(searchResult.value).to.have.length(1);
    expect(searchResult.value[0]).to.deep.equal({ name: 'Deploy tool' });
  });

  it('accepts a plain (non reactive) data array', () => {
    const search = ref('');
    const data = [{ name: 'Deploy something' }];

    const { searchResult } = useFuzzySearch({
      search,
      data,
      options: { keys: ['name'] },
    });

    search.value = 'deploy';

    expect(searchResult.value).to.have.length(1);
  });

  it('does not rebuild the Fuse index when only the search query changes', () => {
    const search = ref('');
    const data = ref([
      { name: 'Deploy something' },
      { name: 'Token generator' },
    ]);

    const { searchResult } = useFuzzySearch({
      search,
      data,
      options: { keys: ['name'] },
    });

    searchResult.value;

    expect(Fuse).toHaveBeenCalledTimes(1);

    search.value = 'deploy';
    searchResult.value;
    search.value = 'token';
    searchResult.value;

    expect(Fuse).toHaveBeenCalledTimes(1);

    data.value = [{ name: 'Deploy tool' }];
    searchResult.value;

    expect(Fuse).toHaveBeenCalledTimes(2);
  });
});
