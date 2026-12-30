import { globSync } from 'node:fs';
import { resolve } from 'node:path';
import { StandardSchemaValidationPipe, type Type } from '@nestjs/common';
import { PIPES_METADATA, ROUTE_ARGS_METADATA } from '@nestjs/common/internal';
import { MetadataScanner } from '@nestjs/core';

const loadControllers = async (): Promise<Type[]> => {
  const modules = await Promise.all(
    globSync('src/**/*.controller.ts').map(
      (file) => import(resolve(file)) as Promise<Record<string, unknown>>,
    ),
  );
  return modules
    .flatMap((exports) => Object.values(exports))
    .filter((value): value is Type => typeof value === 'function');
};

const hasSchema = (controller: Type): boolean =>
  new MetadataScanner()
    .getAllMethodNames(controller.prototype)
    .flatMap((name) =>
      Object.values<{ schema?: unknown }>(
        Reflect.getMetadata(ROUTE_ARGS_METADATA, controller, name) ?? {},
      ),
    )
    .some(({ schema }) => schema !== undefined);

const hasPipe = (controller: Type): boolean =>
  (Reflect.getMetadata(PIPES_METADATA, controller) ?? []).includes(
    StandardSchemaValidationPipe,
  );

describe('Schema validation', () => {
  it('is applied to every controller that uses schemas', async () => {
    const controllers = (await loadControllers()).filter(hasSchema);

    expect(controllers).not.toHaveLength(0);
    expect(
      controllers
        .filter((controller) => !hasPipe(controller))
        .map(({ name }) => name),
    ).toEqual([]);
  });
});
