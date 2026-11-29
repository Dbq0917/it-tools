import { flushPromises, mount } from '@vue/test-utils';
import type { Ref } from 'vue';
import { defineComponent } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useQueryParamOrStorage } from './queryParams';

const storageName = 'regex-tester:regex';

function createTestRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  });
}

function mountQueryParam(router: ReturnType<typeof createTestRouter>) {
  let queryParam: Ref<string>;

  const wrapper = mount(
    defineComponent({
      setup() {
        queryParam = useQueryParamOrStorage({ name: 'regex', storageName, defaultValue: '' });

        return () => null;
      },
    }),
    { global: { plugins: [router] } },
  );

  return { wrapper, queryParam: queryParam! };
}

describe('useQueryParamOrStorage', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('uses the query parameter instead of an older stored value', async () => {
    localStorage.setItem(storageName, 'stored');

    const router = createTestRouter();
    await router.push('/?regex=from-link');

    const queryParam = mountQueryParam(router);
    await flushPromises();

    expect(queryParam.queryParam.value).toBe('from-link');

    queryParam.wrapper.unmount();
  });

  it('writes input values to the query parameter and storage without pushing history', async () => {
    const router = createTestRouter();
    await router.push('/?regex=initial');

    const queryParam = mountQueryParam(router);
    const pushSpy = vi.spyOn(router, 'push');
    const replaceSpy = vi.spyOn(router, 'replace');
    await flushPromises();

    queryParam.queryParam.value = 'typed';
    await flushPromises();

    expect(router.currentRoute.value.query.regex).toBe('typed');
    expect(localStorage.getItem(storageName)).toBe('typed');
    expect(replaceSpy).toHaveBeenCalled();
    expect(pushSpy).not.toHaveBeenCalled();

    queryParam.wrapper.unmount();
  });

  it('replays the query parameter value on popstate', async () => {
    const router = createTestRouter();
    await router.push('/?regex=first');

    const queryParam = mountQueryParam(router);
    await flushPromises();

    await router.push('/?regex=second');
    await flushPromises();
    expect(queryParam.queryParam.value).toBe('second');

    const popstate = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));
    window.history.back();
    await popstate;
    await flushPromises();

    expect(window.location.search).toBe('?regex=first');
    expect(queryParam.queryParam.value).toBe('first');

    queryParam.queryParam.value = 'edited';
    await flushPromises();

    expect(router.currentRoute.value.query.regex).toBe('edited');
    expect(localStorage.getItem(storageName)).toBe('edited');

    queryParam.wrapper.unmount();
  });
});
