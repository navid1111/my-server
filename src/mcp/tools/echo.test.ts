import { echoTool } from './echo';

test('echo returns the same string', async () => {
  const result = await echoTool.handler({ message: 'hello' });
  expect(result.echoed).toBe('hello');
});

test('echo returns an empty string when input is empty', async () => {
  const result = await echoTool.handler({ message: '' });
  expect(result.echoed).toBe('');
});
