/**
 * Asks the terminal to copy text (OSC 52), which also works over SSH. A
 * terminal may ignore the request and never answers, so say that copying was
 * requested, not that it worked.
 */
export const copyToClipboard = (text: string) => {
  const encoded = Buffer.from(text).toString("base64");
  process.stdout.write(`\u001b]52;c;${encoded}\u0007`);
};
