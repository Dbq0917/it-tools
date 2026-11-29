import { useRouteQuery } from '@vueuse/router';
import { computed } from 'vue';
import { useStorage } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';

export { useQueryParam, useQueryParamOrStorage };

const transformers = {
  number: {
    fromQuery: (value: string) => Number(value),
    toQuery: (value: number) => String(value),
  },
  string: {
    fromQuery: (value: string) => value,
    toQuery: (value: string) => value,
  },
  boolean: {
    fromQuery: (value: string) => value.toLowerCase() === 'true',
    toQuery: (value: boolean) => (value ? 'true' : 'false'),
  },
  object: {
    fromQuery: (value: string) => {
      return JSON.parse(value);
    },
    toQuery: (value: object) => JSON.stringify(value),
  },
};

function useQueryParam<T>({ name, defaultValue }: { name: string; defaultValue: T }) {
  const type = typeof defaultValue;
  const transformer = transformers[type as keyof typeof transformers] ?? transformers.string;

  const proxy = useRouteQuery(name, transformer.toQuery(defaultValue as never));

  return computed<T>({
    get() {
      return transformer.fromQuery(proxy.value) as unknown as T;
    },
    set(value) {
      proxy.value = transformer.toQuery(value as never);
    },
  });
}

function useQueryParamOrStorage<T>({ name, storageName, defaultValue }: { name: string; storageName: string; defaultValue: T }) {
  const type = typeof defaultValue;
  const transformer = transformers[type as keyof typeof transformers] ?? transformers.string;

  const route = useRoute();
  const router = useRouter();
  const storageRef = useStorage(storageName, defaultValue);
  const proxyDefaultValue = transformer.toQuery(defaultValue as never);

  const getQueryValue = (): string | undefined => {
    const queryValue = route.query[name];

    if (queryValue === undefined || queryValue === null) {
      return undefined;
    }

    return Array.isArray(queryValue) ? queryValue[0] ?? '' : queryValue;
  };

  const readValue = (): T => {
    const queryValue = getQueryValue();

    return (queryValue === undefined
      ? storageRef.value
      : transformer.fromQuery(queryValue)) as unknown as T;
  };

  const r = ref(readValue()) as Ref<T>;

  let pendingQueryValue: string | undefined;
  let hasPendingWrite = false;
  let pendingWriteId = 0;

  const syncFromRoute = () => {
    const value = readValue();
    if (value !== r.value) {
      r.value = value;
    }
  };

  watch(r,
    (value) => {
      const queryValue = transformer.toQuery(value as never);
      const routeQueryValue = queryValue === proxyDefaultValue ? undefined : queryValue;
      const writeId = ++pendingWriteId;

      hasPendingWrite = true;
      pendingQueryValue = routeQueryValue;
      if (getQueryValue() !== routeQueryValue) {
        void Promise.resolve(
          router.replace({
            path: route.path,
            query: { ...route.query, [name]: routeQueryValue },
            hash: route.hash,
          }),
        ).then(
          () => {
            if (writeId === pendingWriteId) {
              hasPendingWrite = false;
              pendingQueryValue = undefined;
              syncFromRoute();
            }
          },
          () => {
            if (writeId === pendingWriteId) {
              hasPendingWrite = false;
              pendingQueryValue = undefined;
              syncFromRoute();
            }
          },
        );
      }
      else {
        hasPendingWrite = false;
        pendingQueryValue = undefined;
      }
      storageRef.value = value as never;
    },
    { deep: true, flush: 'sync' });

  watch(
    getQueryValue,
    (queryValue) => {
      if (hasPendingWrite && queryValue !== pendingQueryValue) {
        return;
      }
      if (hasPendingWrite && queryValue === pendingQueryValue) {
        hasPendingWrite = false;
        pendingQueryValue = undefined;
      }
      syncFromRoute();
    },
    { flush: 'sync' },
  );

  return r;
}
