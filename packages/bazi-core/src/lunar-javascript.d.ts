declare module 'lunar-javascript' {
  export const Solar: {
    fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number
    ): any;
    fromYmd(year: number, month: number, day: number): any;
  };
  export const Lunar: {
    fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number
    ): any;
    fromYmd(year: number, month: number, day: number): any;
  };
  const _default: { Solar: typeof Solar; Lunar: typeof Lunar };
  export default _default;
}
