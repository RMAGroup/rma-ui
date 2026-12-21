/// <reference types="bun" />
import { expect, test } from 'bun:test';
import { shortPersonName } from './shortPersonName';

test('shortPersonName_WithATitleAndSurname_ShouldShowTheFirstNameAndSurnameInitial', () => {
  expect(shortPersonName('Ms. Arunroje Poonpermpholsiri')).toBe('Arunroje P.');
  expect(shortPersonName('Miss Sopha Nomai')).toBe('Sopha N.');
  expect(shortPersonName('Mr Thaweesak Example')).toBe('Thaweesak E.');
});

test('shortPersonName_WithSeveralSurnameWords_ShouldUseTheLastWordsInitial', () => {
  expect(shortPersonName('Mrs. Anna van Berg')).toBe('Anna B.');
});

test('shortPersonName_WithOneWordOrAnAccount_ShouldShowItWhole', () => {
  expect(shortPersonName('somchai.p')).toBe('somchai.p');
  expect(shortPersonName('Ms. Tawan')).toBe('Tawan');
  expect(shortPersonName('')).toBe('');
});
