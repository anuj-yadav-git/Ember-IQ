function OutputPanel({ output }) {
  const hasCpuTime =
    output?.cpuTime !== null &&
    output?.cpuTime !== undefined &&
    output?.cpuTime !== "";
  const hasMemory =
    output?.memory !== null &&
    output?.memory !== undefined &&
    output?.memory !== "";

  return (
    <div className="h-full bg-base-100 flex flex-col">
      <div className="px-4 py-2 bg-base-200 border-b border-base-300 flex items-center justify-between">
        <span className="font-semibold text-sm">Output</span>
        {(hasCpuTime || hasMemory) && (
          <div className="flex items-center gap-3 text-xs text-base-content/60 font-mono">
            {hasCpuTime && <span>CPU: {output.cpuTime}s</span>}
            {hasMemory && <span>Mem: {output.memory} KB</span>}
          </div>
        )}
      </div>
      <div className="flex-1 overflow-auto p-4">
        {output === null ? (
          <p className="text-base-content/50 text-sm">
            Click "Run Code" to see the output here...
          </p>
        ) : output.success ? (
          output.output ? (
            <pre className="text-sm font-mono text-success whitespace-pre-wrap">
              {output.output}
            </pre>
          ) : (
            <p className="text-base-content/50 text-sm font-mono">No output</p>
          )
        ) : (
          <div>
            {output.output && (
              <pre className="text-sm font-mono text-base-content whitespace-pre-wrap mb-2">
                {output.output}
              </pre>
            )}
            <pre className="text-sm font-mono text-error whitespace-pre-wrap">
              {output.error}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
export default OutputPanel;
