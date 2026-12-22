import { test, expect } from "@playwright/test";

test.describe("Ruang Ide Menulis E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("1. Roda Ide: tambah opsi kustom, putar roda, dan kirim ke Studio Cerita", async ({ page }) => {
    await expect(page.locator("h1")).toHaveText("Ruang Ide Menulis");
    await expect(page.locator("#wheelTabs .tab-btn.active")).toHaveAttribute("data-wheel", "pengalaman");

    // Tambah opsi baru ke roda
    await page.fill("#newOptionInput", "Jalan sore sendirian");
    await page.click("#addOptionBtn");
    await expect(page.locator("#optionChips")).toContainText("Jalan sore sendirian");

    // Putar roda hingga selesai dan tombol lanjut aktif
    await page.click("#spinBtn");
    await expect(page.locator("#sendToStudioBtn")).toBeEnabled({ timeout: 8000 });
    const pickedText = await page.locator("#resultValue").textContent();
    expect(pickedText).toBeTruthy();

    // Kirim hasil roda ke Studio Cerita
    await page.click("#sendToStudioBtn");
    await expect(page.locator("#studioView")).toHaveClass(/active/);
    await expect(page.locator("#storyTitle")).toHaveValue(pickedText);
  });

  test("2. Studio Cerita: simpan karakter, alur 4 titik, persist setelah reload, dan prompt AI", async ({ page }) => {
    await page.click('[data-view="studioView"]');
    await expect(page.locator("#studioView")).toHaveClass(/active/);

    await page.fill("#storyTitle", "Kopi Terakhir di Stasiun");
    await page.fill("#charName", "Aku sendiri");
    await page.fill("#charWant", "Pulang tepat waktu");
    await page.fill("#plotStart", "Hujan deras sore hari");
    await page.fill("#plotEnd", "Belajar menerima rencana yang tertunda");
    await page.fill("#storyDraft", "Kereta terakhir baru saja berangkat dua menit sebelum aku tiba.");

    // Reload untuk memastikan localStorage menyimpan data
    await page.reload();
    await page.click('[data-view="studioView"]');
    await expect(page.locator("#storyTitle")).toHaveValue("Kopi Terakhir di Stasiun");
    await expect(page.locator("#charName")).toHaveValue("Aku sendiri");
    await expect(page.locator("#storyDraft")).toHaveValue("Kereta terakhir baru saja berangkat dua menit sebelum aku tiba.");

    // Uji mode Rekan Diskusi AI (tanpa API key -> mode prompt siap salin)
    await page.click('button:has-text("Jembatani ke Akhir")');
    await expect(page.locator("#aiOutputBox")).toContainText("Mode Prompt Siap Salin");
    await expect(page.locator("#aiOutputBox")).toContainText("Kopi Terakhir di Stasiun");

    // Uji Generate Ide Karakter (AI) dengan mock API response
    await page.route("**/generativelanguage.googleapis.com/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  charName: "Nadia, desainer junior yang kelelahan",
                  charWant: "Menikmati akhir pekan tanpa pesan kerja",
                  charFlaw: "Selalu merasa bersalah saat menolak permintaan orang",
                  charHabit: "Menyimpan struk belanja di saku jaket kiri"
                })
              }]
            }
          }]
        })
      });
    });

    await page.fill("#geminiKeyInput", "AIzaFakeKeyForTest");
    await page.click("#genCharAiBtn");
    await expect(page.locator("#charName")).toHaveValue("Nadia, desainer junior yang kelelahan");
    await expect(page.locator("#charHabit")).toHaveValue("Menyimpan struk belanja di saku jaket kiri");
  });

  test("3. Buku Refleksi: tambah bab baru, isi refleksi, persist, dan rapikan kejelasan", async ({ page }) => {
    await page.click('[data-view="bookView"]');
    await expect(page.locator("#bookView")).toHaveClass(/active/);

    await page.click("#newChapterBtn");
    await page.fill("#chapTitle", "Bab 3: Belajar Pelan-Pelan");
    await page.fill("#chapMemory", "Saat pertama kali mencoba berbicara di depan tim.");
    await page.fill("#chapStruggle", "Suaraku bergetar dan aku lupa poin utamanya.");
    await page.fill("#chapLesson", "Tidak apa-apa gugup, yang penting tetap jujur.");

    await page.reload();
    await page.click('[data-view="bookView"]');
    const selectedText = await page.locator("#chapterSelect option:checked").textContent();
    expect(selectedText).toContain("Bab 3: Belajar Pelan-Pelan");

    await page.click('button:has-text("Rapikan Kejelasan")');
    await expect(page.locator("#bookAiOutput")).toContainText("Bab 3: Belajar Pelan-Pelan");
  });

  test("4. Bank Ide: simpan catatan cepat, cari ide, dan kirim ke Studio", async ({ page }) => {
    await page.fill("#draftTitle", "Catatan Hujan Pagi");
    await page.fill("#draftBody", "Aroma tanah basah selalu mengingatkan masa sekolah.");
    await page.click("#saveIdeaBtn");

    await page.click('[data-view="bankView"]');
    await expect(page.locator("#bankView")).toHaveClass(/active/);
    await expect(page.locator("#ideaList")).toContainText("Catatan Hujan Pagi");

    await page.fill("#searchInput", "Hujan");
    await expect(page.locator("#ideaList .idea-card")).toHaveCount(1);

    await page.click('#ideaList button:has-text("Kembangkan di Studio")');
    await expect(page.locator("#studioView")).toHaveClass(/active/);
    await expect(page.locator("#storyTitle")).toHaveValue("Catatan Hujan Pagi");
  });
});
