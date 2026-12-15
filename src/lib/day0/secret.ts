// A line typed with nothing shown on the screen: for the access code. It works only at a real terminal, so that nothing a pipe, a script
// or a program feeds in can stand for the owner typing it. What is typed is returned and kept nowhere else: no echo, no log, no history.

type In = Pick<NodeJS.ReadStream, "isTTY" | "resume" | "pause" | "setEncoding" | "on" | "off"> & { setRawMode?: (mode: boolean) => unknown };
type Out = Pick<NodeJS.WriteStream, "isTTY" | "write">;

export function typeSecret(prompt: string, stdin: In = process.stdin, stdout: Out = process.stdout): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || !stdout.isTTY || !stdin.setRawMode) {
      reject(new Error("The access code has to be typed at a terminal. Nothing was sent."));
      return;
    }
    let typed = "";
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    const end = (failure?: Error) => {
      stdin.off("data", onData);
      stdin.setRawMode?.(false);
      stdin.pause();
      stdout.write("\n");
      if (failure) reject(failure);
      else resolve(typed);
    };
    const onData = (chunk: string) => {
      // A pasted code comes in one piece, so every character of the piece is read.
      for (const char of chunk) {
        if (char === "\r" || char === "\n") return end();
        if (char === "\u0003") return end(new Error("Stopped. Nothing was sent."));
        if (char === "\u007f" || char === "\b") typed = typed.slice(0, -1);
        else if (char >= " ") typed += char;
      }
    };
    stdin.on("data", onData);
  });
}
