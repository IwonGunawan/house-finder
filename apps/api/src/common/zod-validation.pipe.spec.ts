import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

const schema = z.object({
  name: z.string().min(1),
  radiusKm: z.number().positive(),
});

describe('ZodValidationPipe', () => {
  it('returns the parsed value on success', () => {
    const pipe = new ZodValidationPipe(schema);

    expect(pipe.transform({ name: 'Rumah', radiusKm: 5 })).toEqual({
      name: 'Rumah',
      radiusKm: 5,
    });
  });

  it('answers 400 with field paths on failure', () => {
    const pipe = new ZodValidationPipe(schema);

    try {
      pipe.transform({ name: '', radiusKm: -1 });
      throw new Error('expected the pipe to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      const response = (error as BadRequestException).getResponse() as {
        message: string;
        issues: { path: string; message: string }[];
      };
      expect(response.message).toBe('Data tidak valid.');
      expect(response.issues.map((issue) => issue.path).sort()).toEqual([
        'name',
        'radiusKm',
      ]);
    }
  });
});
