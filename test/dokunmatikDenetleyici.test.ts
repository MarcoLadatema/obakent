import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DokunmatikDenetleyici } from "../src/girdi/dokunmatikDenetleyici";

function tuvalKur() {
  const tuval = Object.assign(new EventTarget(), { setPointerCapture: vi.fn() });
  const eylemler = {
    dokun: vi.fn(),
    kaydır: vi.fn(),
    yakınlaştır: vi.fn(),
    döndür: vi.fn(),
    kutuSeçilebilirMi: vi.fn(() => true),
    kutuyuÇiz: vi.fn(),
    kutuyuSeç: vi.fn(),
    kutuyuGizle: vi.fn(),
    tutulabilirMi: vi.fn((_x: number, _y: number) => false),
    taşı: vi.fn(),
  };
  const denetleyici = new DokunmatikDenetleyici(tuval as unknown as HTMLCanvasElement, eylemler);
  const gönder = (tür: string, kimlik: number, x: number, y: number, pointerType = "touch") => {
    tuval.dispatchEvent(
      Object.assign(new Event(tür), { pointerId: kimlik, pointerType, clientX: x, clientY: y }),
    );
  };
  return { ...eylemler, gönder, güncelle: () => denetleyici.güncelle() };
}

describe("dokunmatik denetleyici", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("tutulabilen şeyin üstünden başlayan sürükleme kamerayı değil onu taşır", () => {
    const { gönder, tutulabilirMi, taşı, kaydır, dokun } = tuvalKur();
    tutulabilirMi.mockImplementation((x: number) => x < 200);
    gönder("pointerdown", 1, 100, 100);
    gönder("pointermove", 1, 130, 110);
    gönder("pointerup", 1, 130, 110);
    expect(taşı).toHaveBeenLastCalledWith(130, 110);
    expect(kaydır).not.toHaveBeenCalled();
    expect(dokun).not.toHaveBeenCalled();
    // Başka yerden başlayan sürükleme kamerayı kaydırır.
    gönder("pointerdown", 2, 300, 100);
    gönder("pointermove", 2, 330, 110);
    gönder("pointerup", 2, 330, 110);
    expect(kaydır).toHaveBeenCalled();
    expect(taşı).toHaveBeenCalledTimes(1);
  });

  it("hafif parmak hareketini dokunuş sayar ve fareyi yok sayar", () => {
    const { gönder, dokun, kaydır } = tuvalKur();
    gönder("pointerdown", 1, 100, 120, "mouse");
    gönder("pointerup", 1, 100, 120, "mouse");
    gönder("pointerdown", 2, 100, 120);
    gönder("pointermove", 2, 103, 123);
    gönder("pointerup", 2, 103, 123);
    expect(dokun).toHaveBeenCalledExactlyOnceWith(103, 123);
    expect(kaydır).not.toHaveBeenCalled();
  });

  it("sürüklemenin sonunda seçim veya emir üretmez", () => {
    const { gönder, dokun, kaydır } = tuvalKur();
    gönder("pointerdown", 2, 30, 20);
    gönder("pointermove", 2, 50, 25);
    gönder("pointermove", 2, 55, 26);
    gönder("pointerup", 2, 55, 26);
    expect(kaydır.mock.calls).toEqual([
      [20, 5],
      [5, 1],
    ]);
    expect(dokun).not.toHaveBeenCalled();
  });

  it("iki parmakla yakınlaşır ve bir parmak kaldırıldığında komut üretmez", () => {
    const { gönder, dokun, kaydır, yakınlaştır, döndür } = tuvalKur();
    gönder("pointerdown", 2, 20, 10);
    gönder("pointerdown", 3, 40, 10);
    gönder("pointermove", 3, 60, 10);
    gönder("pointerup", 3, 60, 10);
    gönder("pointermove", 2, 35, 15);
    gönder("pointerup", 2, 35, 15);
    expect(yakınlaştır).toHaveBeenCalledExactlyOnceWith(0.5);
    expect(döndür).not.toHaveBeenCalled();
    expect(kaydır).not.toHaveBeenCalled();
    expect(dokun).not.toHaveBeenCalled();
  });

  it.each(["pointercancel", "lostpointercapture"])("%s sonrası yeni dokunuş kabul eder", (olay) => {
    const { gönder, dokun } = tuvalKur();
    gönder("pointerdown", 2, 20, 10);
    gönder(olay, 2, 20, 10);
    gönder("pointerup", 2, 20, 10);
    gönder("pointerdown", 3, 20, 10);
    gönder("pointerup", 3, 20, 10);
    expect(dokun).toHaveBeenCalledExactlyOnceWith(20, 10);
  });

  it("basılı tutup sürükleyince alanı çizer ve yalnızca bırakılınca seçer", () => {
    const { gönder, dokun, kaydır, kutuyuÇiz, kutuyuGizle, kutuyuSeç } = tuvalKur();
    gönder("pointerdown", 1, 100, 120);
    vi.advanceTimersByTime(350);
    expect(kutuyuÇiz).toHaveBeenCalledExactlyOnceWith(100, 120, 100, 120);
    gönder("pointermove", 1, 40, 80);
    expect(kutuyuÇiz).toHaveBeenLastCalledWith(100, 120, 40, 80);
    expect(kutuyuSeç).not.toHaveBeenCalled();
    gönder("pointerup", 1, 40, 80);
    expect(kutuyuSeç).toHaveBeenCalledExactlyOnceWith(100, 120, 40, 80);
    expect(kutuyuGizle).toHaveBeenCalledOnce();
    expect(kaydır).not.toHaveBeenCalled();
    expect(dokun).not.toHaveBeenCalled();
  });

  it("ikinci parmak tutulmakta olan seçim kutusunu iptal eder", () => {
    const { gönder, kutuyuGizle, kutuyuSeç, dokun } = tuvalKur();
    gönder("pointerdown", 1, 100, 120);
    vi.advanceTimersByTime(350);
    gönder("pointermove", 1, 40, 80);
    gönder("pointerdown", 2, 120, 120);
    expect(kutuyuGizle).toHaveBeenCalledOnce();
    gönder("pointerup", 2, 120, 120);
    gönder("pointerup", 1, 40, 80);
    expect(kutuyuSeç).not.toHaveBeenCalled();
    expect(dokun).not.toHaveBeenCalled();
  });

  it("emir veya yerleştirme kipinde basılı tutma kutu seçimi başlatmaz", () => {
    const { gönder, kutuSeçilebilirMi, kutuyuÇiz, dokun } = tuvalKur();
    kutuSeçilebilirMi.mockReturnValue(false);
    gönder("pointerdown", 1, 100, 120);
    vi.advanceTimersByTime(350);
    gönder("pointerup", 1, 100, 120);
    expect(kutuyuÇiz).not.toHaveBeenCalled();
    expect(dokun).toHaveBeenCalledExactlyOnceWith(100, 120);
  });

  it("aynı mesafede iki yönlü dönüş yakınlaştırmayı değiştirmez", () => {
    const { gönder, güncelle, döndür, yakınlaştır } = tuvalKur();
    gönder("pointerdown", 1, 80, 100);
    gönder("pointerdown", 2, 120, 100);
    gönder("pointermove", 1, 100, 80);
    gönder("pointermove", 2, 100, 120);
    güncelle();
    expect(döndür).toHaveBeenLastCalledWith(Math.PI / 2);
    gönder("pointermove", 1, 80, 100);
    gönder("pointermove", 2, 120, 100);
    güncelle();
    expect(döndür).toHaveBeenLastCalledWith(-Math.PI / 2);
    expect(yakınlaştır).not.toHaveBeenCalled();
  });

  it("aynı karede yakınlaştırıp döner ve açı sınırında sıçramaz", () => {
    const { gönder, güncelle, döndür, yakınlaştır } = tuvalKur();
    gönder("pointerdown", 1, 120, 98);
    gönder("pointerdown", 2, 80, 102);
    gönder("pointermove", 1, 140, 104);
    gönder("pointermove", 2, 60, 96);
    güncelle();
    expect(yakınlaştır).toHaveBeenCalledExactlyOnceWith(0.5);
    expect(döndür.mock.calls[0]?.[0]).toBeCloseTo(2 * Math.atan(0.1));
  });
});
