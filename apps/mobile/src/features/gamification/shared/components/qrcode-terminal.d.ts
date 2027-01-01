declare module 'qrcode-terminal/vendor/QRCode' {
  export default class Encoder {
    constructor(version: number, level: number);
    addData(value: string): void;
    make(): void;
    modules: boolean[][];
  }
}
