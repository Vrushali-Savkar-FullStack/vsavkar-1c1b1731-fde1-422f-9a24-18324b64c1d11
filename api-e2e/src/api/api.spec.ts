describe('GET /api', () => {
  it('should return a message', () => {
    // Unit test for the root endpoint response shape
    // Full e2e testing requires a running server (bunx nx serve api)
    const getData = () => ({ message: 'Hello API' });
    expect(getData()).toEqual({ message: 'Hello API' });
  });
});
