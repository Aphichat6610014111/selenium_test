const { Builder, By, Key, until } = require('selenium-webdriver');

(async function testAutoPartBuyNowFlow() {
  let driver = await new Builder().forBrowser('chrome').build();

  async function clickByTextWithFallback(driver, text, timeout = 10000) {
    try {
      const el = await driver.wait(
        until.elementLocated(By.xpath(`//*[normalize-space(text())='${text}']`)),
        timeout
      );
      await driver.wait(until.elementIsVisible(el), 5000);
      await driver.executeScript("arguments[0].scrollIntoView({block:'center'}); arguments[0].click();", el);
      return true;
    } catch {
      // Fallback scan DOM manually
      const clicked = await driver.executeScript(function(txt){
        function isVisible(el){
          if(!el) return false;
          const s = window.getComputedStyle(el);
          return s && s.display!=='none' && s.visibility!=='hidden' && el.offsetParent!==null;
        }
        const candidates = Array.from(document.querySelectorAll('#root div, #root button, #root [tabindex]'));
        for(const c of candidates){
          if(!isVisible(c)) continue;
          if((c.innerText||c.textContent||'').trim().toLowerCase() === txt.toLowerCase()){
            c.scrollIntoView({block:'center'});
            c.click();
            return true;
          }
        }
        return false;
      }, text);
      return clicked;
    }
  }

  try {
    // ====================
    // Login → Product → Buy Now → Checkout → Purchase Order → Receipt
    // ====================
    await driver.get('http://localhost:8081');
    await driver.sleep(3000);

    async function slowType(element, text, delay = 150) {
      for (let char of text) {
        await element.sendKeys(char);
        await driver.sleep(delay);
      }
    }

    // Login
    await driver.wait(until.elementLocated(By.xpath('//*[@id="root"]/div/div[1]/div[2]/div[2]/div[1]/div')), 5000).click();

    const emailField = await driver.findElement(By.xpath('//*[@id="root"]/div/div[2]/div/div[2]/div[1]/div[2]/div/div[2]/div/div/div/div[2]/div/div/div[3]/div/div/div[2]/div[3]/input'));
    await slowType(emailField, 'ole@gmail.com', 150);

    const passwordField = await driver.findElement(By.xpath('//*[@id="root"]/div/div[2]/div/div[2]/div[1]/div[2]/div/div[2]/div/div/div/div[2]/div/div/div[3]/div/div/div[2]/div[4]/input'));
    await slowType(passwordField, '123456', 150);

    await driver.sleep(500);
    await driver.findElement(By.xpath('//*[@id="root"]/div/div[2]/div/div[2]/div[1]/div[2]/div/div[2]/div/div/div/div[2]/div/div/div[3]/div/div/div[2]/div[5]/div/div')).click();
    await driver.sleep(2500);
    console.log('✅ Login สำเร็จ');

    // Product Tab
    const productTab = await driver.wait(
      until.elementLocated(By.xpath('//*[@id="root"]/div/div[2]/div/div[2]/div[1]/div/div/div[2]/div/div/div/div[2]/div/div[2]/div[2]/div[2]/a')),
      7000
    );
    await driver.executeScript("arguments[0].scrollIntoView({block:'center'}); arguments[0].click();", productTab);
    await driver.sleep(2500);

    // Select Product
    const selectProduct = await driver.wait(
      until.elementLocated(By.xpath('//*[@id="root"]/div/div[2]/div/div[2]/div[1]/div/div/div[2]/div/div/div/div[2]/div/div[1]/div[2]/div/div/div/div/div/div[3]/div/div/div/div[1]/div/div[1]')),
      15000
    );
    await driver.executeScript('arguments[0].scrollIntoView({block:"center"}); arguments[0].click();', selectProduct);
    await driver.sleep(2500);

    // Buy Now
    await clickByTextWithFallback(driver, 'Buy Now');
    await driver.sleep(2000);

    // Checkout
    await clickByTextWithFallback(driver, 'Checkout') || await clickByTextWithFallback(driver, 'ชำระเงิน');
    await driver.sleep(2000);

    // Purchase Order
    const purchaseOrderBtn = await driver.wait(
      until.elementLocated(By.xpath('//*[@id="root"]/div/div[2]/div/div[2]/div[1]/div[4]/div/div[2]/div/div/div/div[2]/div/div[3]/div/div/div[2]/div[5]/div')),
      8000
    );
    await driver.executeScript('arguments[0].scrollIntoView({block:"center"}); arguments[0].click();', purchaseOrderBtn);

    await driver.wait(until.titleContains('Receipt'), 5000);
    console.log('✅ ไปถึงหน้า Receipt สำเร็จ');

    // รอหน้า Receipt 5 วิ ให้โหลดเสถียร
    await driver.sleep(5000);

    // ====================
    // Review Flow
    // ====================
    await clickByTextWithFallback(driver, 'รีวิวสินค้า');
    await driver.sleep(2500);

    await clickByTextWithFallback(driver, 'Leave a Review');
    await driver.sleep(2500);

    // Textarea
    const reviewTextarea = await driver.wait(
      until.elementLocated(By.css("textarea.css-textinput-11aywtz")),
      5000
    );
    await reviewTextarea.sendKeys('สินค้าดีมากๆเลยครับ');

    // รอ 3 วิ ก่อน Submit
    await driver.sleep(3000);

    // Submit Review
    await clickByTextWithFallback(driver, 'Submit');
    await driver.sleep(2000);

    console.log('🎉 รีวิวเรียบร้อย จบ flow ทั้งหมด ✅');

  } catch (err) {
    console.error('❌ เกิดข้อผิดพลาด', err);
  } finally {
    await driver.quit();
  }
})();
