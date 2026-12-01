<script setup lang="ts">
import _ from 'lodash';
import { type UseValidationRule, useValidation } from '@/composable/validation';
import CInputText from '@/ui/c-input-text/c-input-text.vue';

const props = withDefaults(
  defineProps<{
    transformer?: (v: string) => string
    inputValidationRules?: UseValidationRule<string>[]
    inputLabel?: string
    inputPlaceholder?: string
    inputDefault?: string
    outputLabel?: string
    outputLanguage?: string
    debounce?: number
    debounceThreshold?: number
  }>(),
  {
    transformer: _.identity,
    inputValidationRules: () => [],
    inputLabel: 'Input',
    inputDefault: '',
    inputPlaceholder: 'Input...',
    outputLabel: 'Output',
    outputLanguage: '',
    debounce: 0,
    debounceThreshold: 0,
  },
);

const {
  transformer,
  inputValidationRules,
  inputLabel,
  outputLabel,
  outputLanguage,
  inputPlaceholder,
  inputDefault,
  debounce,
  debounceThreshold,
} = toRefs(props);

const inputElement = ref<typeof CInputText>();

const input = ref(inputDefault.value);
const debouncedInput = ref(inputDefault.value);
const debouncedOutput = ref(transformer.value(inputDefault.value));

const updateDebouncedOutput = _.debounce((value: string) => {
  debouncedInput.value = value;
  debouncedOutput.value = transformer.value(value);
}, debounce.value);

watch(input, (value) => {
  if (debounce.value > 0 && value.length > debounceThreshold.value) {
    updateDebouncedOutput(value);
    return;
  }

  updateDebouncedOutput.cancel();
  debouncedInput.value = value;
});

onBeforeUnmount(() => updateDebouncedOutput.cancel());

const validation = useValidation({ source: debouncedInput, rules: inputValidationRules });

const output = computed(() => {
  if (debounce.value > 0 && input.value.length > debounceThreshold.value) {
    return debouncedOutput.value;
  }

  return transformer.value(input.value);
});
</script>

<template>
  <CInputText
    ref="inputElement"
    v-model:value="input"
    :placeholder="inputPlaceholder"
    :label="inputLabel"
    rows="20"
    autosize
    raw-text
    multiline
    test-id="input"
    :validation="validation"
    monospace
  />

  <div overflow-auto>
    <div mb-5px>
      {{ outputLabel }}
    </div>
    <textarea-copyable :value="output" :language="outputLanguage" :follow-height-of="inputElement?.inputWrapperRef" />
  </div>
</template>
