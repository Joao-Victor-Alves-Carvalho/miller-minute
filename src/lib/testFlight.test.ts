import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { parseDictionary, reverseLookup } from './dictionary';
import { addCustomItems, normalizeProgress } from './progress';
import { DAY } from './srs';
import {
  FLIGHT_TOPICS, addSnag, audiosToDrop, commonCause, confusionQuiz, dropFlight, exampleFor, forgetAudios, nextSnag, nextTopic,
  normalizeTestFlights, openFlight, patchSnag, quickRound, retestDue, startFlight, type Flight, type Snag, type TestFlights,
} from './testFlight';

const NOW = 1_800_000_000_000;
const flight = (n: number, extra: Partial<Flight> = {}): Flight => ({
  id: `f${n}`, topicId: FLIGHT_TOPICS[n]!.id, startedAt: NOW + n, stage: 'done', snags: [], first: { at: NOW, audioId: `a${n}` }, second: { at: NOW, audioId: `b${n}` }, doneAt: NOW, ...extra,
});
const snag = (id: string, cause: Snag['cause'], solution?: string): Snag => ({ id, pt: `pt ${id}`, cause, ...(solution && { solution }) });

describe('voo de teste', () => {
  it('só o inglês tem o recurso', () => {
    expect(modules.filter((m) => m.features.includes('test-flight')).map((m) => m.id)).toEqual(['ingles']);
  });

  it('começa, é retomado de onde parou e pode ser descartado', () => {
    const s = startFlight({ flights: [flight(0)] }, 'dia', NOW);
    expect(openFlight(s)?.stage).toBe('takeoff');
    expect(openFlight(dropFlight(s, `voo-${NOW}`))).toBeUndefined();
  });

  it('escolhe primeiro temas ainda não voados, depois o mais antigo', () => {
    expect(nextTopic([flight(0)], () => 0).id).toBe(FLIGHT_TOPICS[1]!.id);
    expect(nextTopic(FLIGHT_TOPICS.map((_, i) => flight(i))).id).toBe(FLIGHT_TOPICS[0]!.id);
  });

  it('aceita até 3 travas e segue para a próxima sem treino', () => {
    let f = flight(0);
    for (let i = 0; i < 5; i++) f = addSnag(f, `trava ${i}`, 'blank', NOW);
    expect(f.snags).toHaveLength(3);
    expect(nextSnag(patchSnag(f, f.snags[0]!.id, { trained: true }))?.id).toBe(f.snags[1]!.id);
  });

  it('sugere o reteste depois de 2 dias, uma vez, sem expirar', () => {
    const s: TestFlights = { flights: [flight(0)] };
    expect(retestDue(s, NOW + 2 * DAY - 1)).toBeUndefined();
    expect(retestDue(s, NOW + 2 * DAY)?.id).toBe('f0');
    expect(retestDue(s, NOW + 60 * DAY)?.id).toBe('f0');
    expect(retestDue(startFlight(s, 'dia', NOW, 'f0'), NOW + 60 * DAY)).toBeUndefined();
  });

  it('guarda os áudios dos 5 últimos temas e indica só os mais antigos para apagar', () => {
    const s: TestFlights = { flights: [0, 1, 2, 3, 4].map((n) => flight(n)) };
    expect(audiosToDrop(s, FLIGHT_TOPICS[2]!.id).audioIds).toEqual([]);
    const drop = audiosToDrop(s, FLIGHT_TOPICS[5]!.id);
    expect(drop).toEqual({ topics: [FLIGHT_TOPICS[0]!.id], audioIds: ['a0', 'b0'] });
    const after = forgetAudios(s, drop.audioIds)!;
    expect(after.flights[0]!.first).toEqual({ at: NOW });
    expect(after.flights[1]!.first?.audioId).toBe('a1');
  });

  it('nunca perde a referência de um áudio guardado, mesmo com muitos voos', () => {
    const many = [flight(0), ...Array.from({ length: 80 }, (_, i) => flight(1, { id: `x${i}`, first: { at: NOW, text: 't' }, second: undefined }))];
    const kept = normalizeTestFlights({ flights: many })!.flights;
    expect(kept).toHaveLength(61);
    expect(kept[0]!.id).toBe('f0');
  });

  it('"confundi": exemplo de cada forma e escolha em contexto', () => {
    const pairs = [{ en: 'Bring me the book.', pt: 'Traga o livro.' }, { en: 'I take the bus.', pt: 'Pego o ônibus.' }];
    expect(exampleFor('take', pairs)?.en).toBe('I take the bus.');
    expect(exampleFor('tak', pairs)).toBeNull();
    const quiz = confusionQuiz({ pt: 'pegar', solution: 'take', other: 'bring' }, pairs[1]!, pairs[0]!, () => 0);
    expect(quiz.map((q) => [q.prompt, q.answer])).toEqual([['Como se diz "pegar"?', 'take'], ['I ___ the bus.', 'take'], ['___ me the book.', 'bring']]);
    expect(confusionQuiz({ pt: 'x', solution: 'Take', other: 'take' }, null, null)).toEqual([]);
  });

  it('fala rápida: 3 vezes a frase, intercalada com travas antigas do mesmo tipo', () => {
    const current = snag('c', 'blank', 'I forgot');
    const s: TestFlights = { flights: [flight(0, { snags: [snag('a', 'blank', 'Hold on'), snag('b', 'unknown', 'Subway')] }), flight(1, { snags: [current] })] };
    expect(quickRound(s, current).map((p) => p.en)).toEqual(['I forgot', 'Hold on', 'I forgot', 'I forgot']);
  });

  it('mostra só a causa que mais se repete', () => {
    expect(commonCause(undefined)).toBeNull();
    expect(commonCause({ flights: [flight(0, { snags: [snag('a', 'blank'), snag('b', 'blank'), snag('c', 'unknown')] })] })).toBe('blank');
  });

  it('dicionário do português para o inglês', () => {
    const dict = parseDictionary('subway\tmetrô (transporte)\t\t\t\nmeter\tmetro|medidor\t\t\t', 'subway\tmetrô\nunderground\tmetrô');
    expect(reverseLookup(dict, 'Metrô')[0]).toEqual({ en: 'subway', pt: 'Metrô' });
    expect(reverseLookup(dict, 'uma frase bem longa')).toEqual([]);
  });

  it('"não sabia" cria um cartão só', () => {
    const card = { en: 'I took the subway', pt: 'peguei o metrô' };
    const p = addCustomItems(addCustomItems(normalizeProgress({}), [card], NOW), [card], NOW);
    expect(p.custom).toHaveLength(1);
  });

  it('progresso antigo abre; tentativa pulada continua pulada; dados estranhos saem', () => {
    expect(normalizeProgress({}).testFlights).toBeUndefined();
    const f = flight(0, { stage: 'repair', snags: [{ ...snag('a', 'blank'), attempt: '' }] });
    const back = normalizeProgress(JSON.parse(JSON.stringify({ testFlights: { flights: [f, { id: 3 }] } }))).testFlights!;
    expect(back.flights).toEqual([f]);
  });
});
