import { loadPyodide } from 'pyodide';

let pyodidePromise: ReturnType<typeof loadPyodide> | undefined;

self.onmessage = async (event: MessageEvent<{ id: number; code: string }>) => {
  const { id, code } = event.data;
  const stdout: string[] = [];
  const stderr: string[] = [];

  try {
    pyodidePromise ??= loadPyodide({ indexURL: new URL('/pyodide/', self.location.href).href });
    const pyodide = await pyodidePromise;
    pyodide.setStdout({ batched: (line) => stdout.push(line) });
    pyodide.setStderr({ batched: (line) => stderr.push(line) });
    await pyodide.runPythonAsync(code);
    self.postMessage({ id, stdout: stdout.join('\n'), stderr: stderr.join('\n'), exitCode: 0 });
  } catch (error) {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    self.postMessage({
      id,
      stdout: stdout.join('\n'),
      stderr: [stderr.join('\n'), message].filter(Boolean).join('\n'),
      exitCode: 1,
    });
  }
};