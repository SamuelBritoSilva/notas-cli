import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calcularMedia, situacao } from '../src/domain/notas.ts';

describe('calcularMedia', () => {
  it('calcula a média arredondada para uma casa decimal', () => {
    assert.equal(calcularMedia([8, 9, 8.5]), 8.5);
    assert.equal(calcularMedia([3, 2.5, 4]), 3.2);
  });

  it('rejeita lista vazia', () => {
    assert.throws(() => calcularMedia([]), /sem notas/);
  });

  it('rejeita notas fora do intervalo de 0 a 10', () => {
    assert.throws(() => calcularMedia([11]), RangeError);
    assert.throws(() => calcularMedia([-1]), RangeError);
  });
});

describe('situacao', () => {
  it('aprova com média 7 ou mais', () => {
    assert.equal(situacao(7), 'APROVADO');
    assert.equal(situacao(9.5), 'APROVADO');
  });

  it('envia para recuperação com média entre 4 e 7', () => {
    assert.equal(situacao(4), 'RECUPERACAO');
    assert.equal(situacao(6.9), 'RECUPERACAO');
  });

  it('reprova com média abaixo de 4', () => {
    assert.equal(situacao(3.9), 'REPROVADO');
  });
});
