import { useMutation } from '@tanstack/react-query';
import { createClass } from '../services/classesApi';
import type { CreateClassInput, MockCreateClassScenario } from '../types/create-class.types';

interface CreateClassMutationInput {
  input: CreateClassInput;
  scenario: MockCreateClassScenario;
}

export function useCreateClass() {
  return useMutation({
    mutationFn: ({ input, scenario }: CreateClassMutationInput) => createClass(input, scenario),
  });
}
