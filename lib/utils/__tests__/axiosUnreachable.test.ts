import { AxiosError } from 'axios';

jest.mock('next-auth/react', () => ({
  getSession: jest.fn(async () => ({ user: { accessToken: 'token-uji' } })),
  signOut: jest.fn()
}));

jest.mock('@/lib/store/store', () => ({
  store: { dispatch: jest.fn(), getState: jest.fn(() => ({})) },
  persistor: { purge: jest.fn() }
}));

describe('AxiosInstance: server tidak dapat dihubungi', () => {
  it('MUTASI tanpa respons memunculkan pesan untuk user', async () => {
    const { api2 } = require('@/lib/utils/AxiosInstance');
    const { alertStore } = require('@/lib/store/client/useAlert');
    const alert = jest.spyOn(alertStore.getState(), 'alert');

    await expect(
      api2.post(
        '/divisi',
        { nama: 'UJI' },
        {
          adapter: async (config: any) => {
            throw new AxiosError('Network Error', 'ERR_NETWORK', config, {});
          }
        }
      )
    ).rejects.toBeDefined();

    expect(alert).toHaveBeenCalledTimes(1);
    expect(String(alert.mock.calls[0][0].title)).toMatch(
      /TIDAK DAPAT DIHUBUNGI/
    );
  });

  it('request BACA tanpa respons tetap senyap', async () => {
    const { api2 } = require('@/lib/utils/AxiosInstance');
    const { alertStore } = require('@/lib/store/client/useAlert');
    const alert = jest.spyOn(alertStore.getState(), 'alert');
    alert.mockClear();

    await expect(
      api2.get('/divisi', {
        adapter: async (config: any) => {
          throw new AxiosError('Network Error', 'ERR_NETWORK', config, {});
        }
      })
    ).rejects.toBeDefined();

    expect(alert).not.toHaveBeenCalled();
  });
});
