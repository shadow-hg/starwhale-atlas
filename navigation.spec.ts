import { test, expect } from '@playwright/test'

const repository = 'https://github.com/shadow-hg/starwhale-atlas'

test('Only the two explicit source links open GitHub in a separate tab', async ({
  page,
  context,
}) => {
  // Exercise native navigation without depending on GitHub availability.
  await context.route(repository, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>Source</title>' }),
  )
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  await page.locator('#next').click()
  await expect(page.locator('strong')).toHaveText('Frostpeak')
  for (const selector of ['#repository', '#credits .origin a']) {
    if (selector !== '#repository') await page.locator('#credit').click()
    const link = page.locator(selector)
    await expect(link).toHaveAttribute('href', repository)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    const [tab] = await Promise.all([page.waitForEvent('popup'), link.click()])
    await expect(tab).toHaveURL(repository)
    expect(
      await tab.evaluate(() => window.opener === null && !document.referrer),
    ).toBe(true)
    await tab.close()
    await expect(page.locator('strong')).toHaveText('Frostpeak')
  }
  await expect(page.locator('#credits')).toBeVisible()
})

test('Attribution is one click away without leaving the selected world', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  await page.locator('#next').click()
  const credit = page.getByRole('button', { name: '© shadow-hg · 许可' })
  await credit.click()
  const panel = page.getByRole('dialog', {
    name: 'Starwhale Atlas · 星鲸漫游',
  })
  await expect(panel).toBeVisible()
  await expect(panel.locator('.origin a')).toHaveText(repository)
  await expect(panel).toContainText('仅限非商业使用')
  await panel.getByText('使用许可 · License').click()
  await expect(panel.locator('#terms')).toBeVisible()
  await expect(panel.locator('#terms')).toContainText('No commercial use')
  await panel.getByText('第三方声明 · Third-party notices').click()
  await expect(panel.locator('#notices')).toBeVisible()
  await expect(panel.locator('#notices')).toContainText('three.js authors')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(page.locator('strong')).toHaveText('Frostpeak')
  await expect(credit).toBeFocused()
})

test('Planet navigation stays inside the galaxy', async ({ page, context }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('strong')).toHaveText('Tidehaven')
  const { width, height } = page.viewportSize()!
  await page.mouse.move(width / 2, height / 2)
  await page.mouse.down()
  await page.mouse.move(width / 2 + 90, height / 2 + 35, { steps: 4 })
  await page.mouse.up()
  await expect(page.locator('#landmarks')).toBeHidden()
  await page.mouse.wheel(0, -160)
  await page.keyboard.press('Escape')
  for (const [name, control, result] of [
    ['Frostpeak', '#viewfinder', '退出取景'],
    ['Prism City', '#channel', '图像'],
    ['Cloudpost', '#copy-print', '再次拓印'],
    ['Astrarium', '#visit', 'Frostpeak'],
  ]) {
    // Labels move with parallax. Keyboard selection does not wait for them to stop.
    await page.getByRole('button', { name, exact: true }).press('Enter')
    await expect(page.locator('strong')).toHaveText(name)
    await page.waitForTimeout(1000)
    await page.mouse.click(width / 2, height / 2)
    await expect(page.locator(control)).toContainText(result)
    if (name === 'Frostpeak') await page.keyboard.press('Escape')
  }
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('strong')).toHaveText('Tidehaven')
  await page.click('#title')
  await expect(page.locator('body')).toHaveClass(/explore/)
  await expect(page.locator('#subtitle')).toContainText('返回')
  await page.getByRole('button', { name: '星际信箱' }).click()
  await expect(page.locator('#heading')).toHaveText('来自冰川的信')
  await page.keyboard.press('Escape')
  await expect(page.locator('#story')).not.toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#landmarks')).toBeHidden()
  expect(context.pages()).toHaveLength(1)
  expect(errors).toEqual([])
})

test.describe('Compact navigation', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  test('touch selection, zoom, reset and layout', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (entry) => {
      if (entry.type() === 'error') errors.push(entry.text())
    })
    await page.goto('/')
    await expect(page.locator('.tag:visible')).toHaveCount(4)
    for (let i = 0; i < 5; i++) {
      const ok = await page.evaluate(() => {
        const bounds = Array.from(
          document.querySelectorAll(
            '.tag,#title,#next,#prev,#overview,#signature,#tools',
          ),
        )
          .map((tag) => tag.getBoundingClientRect())
          .filter((b) => b.width > 0)
        return bounds.every(
          (r, i) =>
            r.x >= 0 &&
            r.right <= innerWidth &&
            r.y > 0 &&
            r.bottom <= innerHeight &&
            bounds
              .slice(i + 1)
              .every(
                (b) =>
                  r.left >= b.right ||
                  b.left >= r.right ||
                  r.top >= b.bottom ||
                  b.top >= r.bottom,
              ),
        )
      })
      expect(ok).toBeTruthy()
      await page.locator('#next').tap()
    }
    await page.getByRole('button', { name: 'Astrarium', exact: true }).tap()
    await expect(page.locator('strong')).toHaveText('Astrarium')
    const cdp = await page.context().newCDPSession(page)
    const event = (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      distance: number,
    ) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: distance
          ? [
              { x: 195 - distance, y: 410, id: 0 },
              { x: 195 + distance, y: 410, id: 1 },
            ]
          : [],
      })
    await event('touchStart', 38)
    await event('touchMove', 95)
    await event('touchEnd', 0)
    await expect(page.locator('body')).toHaveClass(/inside/)
    await expect(page.locator('.tag:visible')).toHaveCount(0)
    await page.touchscreen.tap(195, 410)
    await expect(page.locator('.tag:visible')).toHaveCount(4)
    await page.locator('#overview').tap()
    await expect(page.locator('strong')).toHaveText('Tidehaven')
    await page.locator('#title').tap()
    await expect(page.locator('#landmarks')).toBeVisible()
    await event('touchStart', 90)
    await event('touchMove', 40)
    await event('touchEnd', 0)
    await expect(page.locator('#landmarks')).toBeHidden()
    await expect(page.locator('.tag:visible')).toHaveCount(4)
    expect(errors).toEqual([])
  })
})

// Only the local test browser gets access to the live Three scene. Step the
// real animation clock to catch a fast meteor without racing a wall timer.
declare global {
  interface Window {
    skyTest: {
      three: typeof import('three')
      renderer: import('three').WebGLRenderer
      view: import('./src/cosmos/view').View
      scene: import('three').Scene
      until: number
      rain: boolean
      tick: (zoom: number) => void
      sun: import('three').DirectionalLight
      lens: import('three').PerspectiveCamera
      bodies: {
        root: import('three').Group
        model?: ReturnType<typeof import('./src/space').createWorld>
        casters: import('three').Mesh[]
      }[]
    }
  }
}
test('Depth, clickable sky, interplanetary flight and idle camera', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `
      const test=window.skyTest={view,scene,until:0,rain:false}
      const step=view.step.bind(view)
      let clock=1
      view.step=(_,idle)=>{
        const due=Math.max(0,test.until-view.t)
        step(clock+=Math.min(85,due*1000),idle)
        if(view.t>=12 && scene.children.filter(o=>o.visible&&o.name==='silver').length>=2)test.rain=true
      }
    `,
    })
  })
  await page.goto('/?demo=1')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  const advance = async (t: number) => {
    await page.evaluate((t) => {
      window.skyTest.until = t
    }, t)
    await page.waitForFunction((t) => window.skyTest.view.t >= t - 0.0001, t)
  }
  const project = async (name: string) =>
    page.evaluate((name) => {
      const { view, scene } = window.skyTest
      const m = scene.children.find((o) => o.visible && o.name === name)!
      const point = m
        .localToWorld(
          m.position.clone().set(name === 'aurora' ? 0.36 : 0, 0, 0),
        )
        .project(view.camera)
      return {
        x: ((1 + point.x) * innerWidth) / 2,
        y: ((1 - point.y) * innerHeight) / 2,
        z: m.position.z,
      }
    }, name)
  const { width, height } = page.viewportSize()!
  await advance(0.6)
  await page.mouse.click(width * 0.316, height * 0.109)
  await advance(2.1)
  expect(
    await page.evaluate(
      () => window.skyTest.scene.getObjectByName('constellation')?.visible,
    ),
  ).toBe(true)
  const ship = await project('traveler')
  await page.mouse.click(ship.x, ship.y)
  await page.mouse.move(width * 0.86, height * 0.58)
  await advance(4)
  const escort = await project('traveler')
  expect(
    Math.hypot(escort.x - width * 0.86, escort.y - height * 0.58),
  ).toBeLessThan(32)
  expect(escort.z).toBeGreaterThan(4)
  expect((await project('star-whale')).z).toBeGreaterThan(4)
  expect((await project('comet')).z).toBeLessThan(-5)
  await advance(6.46)
  const meteor = await project('aurora')
  expect(meteor.z).toBeGreaterThan(3)
  expect(Math.hypot(meteor.x - width / 2, meteor.y - height / 2)).toBeLessThan(
    height * 0.18,
  )
  await page.mouse.click(meteor.x, meteor.y)
  const burst = await page.evaluate(() => {
    const object = window.skyTest.scene.getObjectByName(
      'near-sparks',
    ) as import('three').Points
    const life = object.geometry.getAttribute('life')
    return Array.from({ length: life.count }, (_, i) => life.getX(i)).filter(
      (t) => Math.abs(t - window.skyTest.view.t) < 0.0001,
    ).length
  })
  expect(burst).toBeGreaterThan(30)
  await page.keyboard.press('ArrowRight')
  await advance(6.78)
  expect(await page.evaluate(() => window.skyTest.view.warp)).toBeGreaterThan(
    0.65,
  )
  await expect(page.locator('strong')).toHaveText('Frostpeak')
  await advance(24)
  expect(await page.evaluate(() => window.skyTest.rain)).toBe(true)
  expect(await page.evaluate(() => window.skyTest.view.cruise)).toBeGreaterThan(
    0.6,
  )
  await page.mouse.move(35, 175)
  await advance(25)
  expect(await page.evaluate(() => window.skyTest.view.cruise)).toBeLessThan(
    0.1,
  )
  expect(errors).toEqual([])
})

test('Whale starts in view on the normal homepage and keeps swimming', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        '\nwindow.skyTest = {view,scene,tick:universe.tick};',
    })
  })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  const trace = await page.evaluate(() => {
    const { view, scene, tick } = window.skyTest
    const whale = scene.getObjectByName('star-whale')!
    const sample = (t: number) => {
      view.t = t
      tick(1)
      const { x, y } = whale.position.clone().project(view.camera)
      return {
        x,
        z: whale.position.z,
        inView: whale.visible && Math.abs(x) < 1 && Math.abs(y) < 1,
        opacity: (
          whale.children[0] as import('three').Mesh<
            import('three').BufferGeometry,
            import('three').ShaderMaterial
          >
        ).material.uniforms.alpha.value,
      }
    }
    view.dt = 0
    return Array.from({ length: 361 }, (_, i) => sample(i * 0.5))
  })
  expect(trace.every((p) => p.inView && p.opacity > 0.6)).toBe(true)
  expect(trace[0].z).toBeGreaterThan(3)
  expect(Math.abs(trace[0].x)).toBeLessThan(0.68)
  expect(Math.abs(trace[17].x)).toBeLessThan(0.05)
  expect(trace[17].z).toBeGreaterThan(4)
  // No long disappearance between legs, even if two close passes occur.
  const rear = trace.findIndex((p) => p.z < -6)
  expect(rear).toBeGreaterThan(0)
  expect(trace.slice(rear).some((p) => p.z > 4)).toBe(true)
})

test('The whale bends a background line in the current frame at the camera scale', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('GL_INVALID'))
      errors.push(msg.text())
  })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        '\nwindow.skyTest={view,scene,renderer,three:T};view.step=()=>{};view.t=8.49;',
    })
  })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  const offsets = await page.evaluate(() => {
    const { scene, renderer, view, three: T } = window.skyTest
    renderer.setAnimationLoop(null)
    const whale = scene.getObjectByName('star-whale')!
    const stage = new T.Scene()
    const line = { value: -10 }
    const card = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { line },
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:
          'uniform float line; void main(){gl_FragColor=vec4(vec3(1.-step(1.5,abs(gl_FragCoord.y-line))),1.);}',
      }),
    )
    card.frustumCulled = false
    stage.add(card, whale)
    const gl = renderer.getContext()
    const camera = view.camera.clone()
    return [48, 24, 48].map((distance) => {
      camera.position.z = distance
      camera.updateMatrixWorld()
      const center = whale.position.clone().project(camera)
      const scale =
        (whale.scale.x * camera.projectionMatrix.elements[5]) /
        (distance - whale.position.z)
      const x = Math.round(((1 + center.x) * gl.drawingBufferWidth) / 2)
      const y = Math.floor(
        ((1 + center.y + 0.117 * scale) * gl.drawingBufferHeight) / 2,
      )
      // Subtract the unlit card at the same pose to isolate transmission
      // from the surface pattern. A simple alpha blend peaks at y +/- 1.
      function read(at: number) {
        line.value = at
        renderer.render(stage, camera)
        const pixels = new Uint8Array(64 * 4)
        gl.readPixels(x, y - 4, 1, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        return Array.from(pixels.filter((_, i) => i % 4 === 0))
      }
      const dark = read(-10)
      const signal = read(y + 0.5).map((v, i) => v - dark[i])
      const peak = Math.max(...signal)
      if (gl.getError() || peak < 24)
        throw new Error('No transmitted calibration line')
      return signal.indexOf(peak) - 4
    })
  })
  expect(errors).toEqual([])
  expect(offsets[0]).toBeGreaterThan(2)
  expect(offsets[1]).toBeGreaterThan(offsets[0] * 1.6)
  expect(offsets[2]).toBe(offsets[0])
})

test('A dolly changes scale by depth and keeps whole planets in the shadow map', async ({
  page,
}) => {
  // Hold each swim pose so only the real wheel interaction changes the view.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        '\nwindow.skyTest={view,scene,bodies,sun,tick:universe.tick}; view.step=()=>{}; view.t=8.49;',
    })
  })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  const span = () =>
    page.evaluate(() => {
      const { view, scene, bodies } = window.skyTest
      const whale = scene.getObjectByName('star-whale')!
      const globe = bodies[0].root
      function width(object: import('three').Object3D) {
        const a = object.position.clone(),
          b = a.clone()
        a.x -= object.scale.x
        b.x += object.scale.x
        return b.project(view.camera).x - a.project(view.camera).x
      }
      return {
        whale: width(whale),
        globe: width(globe),
        size: whale.scale.x,
        depth: whale.position.z,
      }
    })
  const wide = await span()
  await page.mouse.wheel(0, -1000)
  await expect(page.locator('.tag:visible')).toHaveCount(0)
  const close = await span()
  expect(wide.depth).toBeGreaterThan(4)
  expect(close.size).toBeCloseTo(wide.size)
  expect(close.globe / wide.globe).toBeCloseTo(2.2)
  expect(close.whale / wide.whale).toBeGreaterThan(2.4)
  await page.evaluate(() => {
    const { view, scene, tick } = window.skyTest
    const whale = scene.getObjectByName('star-whale')!
    while (view.t < 110 && whale.position.z > -7) {
      view.t += 0.5
      tick(2.2)
    }
  })
  const backClose = await span()
  await page.keyboard.press('Escape')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  const backWide = await span()
  expect(backWide.depth).toBeLessThan(-6)
  expect(backClose.whale / backWide.whale).toBeGreaterThan(1)
  expect(backClose.whale / backWide.whale).toBeLessThan(2.1)

  for (let i = 0; i < 5; i++) {
    if (i) await page.keyboard.press('ArrowRight')
    await page.mouse.wheel(0, -1000)
    await expect(page.locator('.tag:visible')).toHaveCount(0)
    await page.mouse.move(640, 360)
    await page.mouse.down()
    await page.mouse.move(640 + i * 49, 421)
    await page.mouse.up()
    const margin = await page.evaluate(async (index) => {
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      const { sun, bodies } = window.skyTest
      const body = bodies[index]
      const point = body.root.position.clone()
      let margin = 1
      for (const caster of body.casters) {
        if (!caster.castShadow) return -1
        const transform = sun.shadow.matrix.clone().multiply(caster.matrixWorld)
        const vertices = caster.geometry.getAttribute('position')
        for (let k = 0; k < vertices.count; k++) {
          const { x, y, z } = point
            .fromBufferAttribute(vertices, k)
            .applyMatrix4(transform)
          margin = Math.min(margin, x, y, z, 1 - x, 1 - y, 1 - z)
        }
      }
      return margin
    }, i)
    expect(margin).toBeGreaterThan(0.005)
    expect(margin).toBeLessThan(0.5)
  }
})

test('House, books, postcards, harbour interactions and clock', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  const pin = (id: string) => page.locator('[data-spot=' + id + ']')
  const story = page.locator('#story')
  const { width, height } = page.viewportSize()!
  await page.mouse.click(width * 0.5, height * 0.5)
  await expect(page.locator('body')).toHaveClass(/explore/)
  await expect(page.locator('.pin:visible')).toHaveCount(10)
  await page.waitForTimeout(750)
  await pin('house').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#heading')).toHaveText('关于这里')
  await page.getByText('翻开建站手记').click()
  await expect(page.locator('#heading')).toHaveText('造一片海')
  await page.getByText('下一页').click()
  await expect(page.locator('#heading')).toHaveText('会呼吸的星空')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('strong')).toHaveText('Tidehaven')
  await page.getByText('读明信片').click()
  await expect(page.locator('#heading')).toHaveText('来自冰川的信')
  await page.getByText('下一封').click()
  await expect(page.locator('#heading')).toHaveText('来自棱镜城的信')
  await expect(page.locator('#story a')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(story).toBeHidden()
  await pin('desk').click()
  await expect(page.locator('#heading')).toHaveText('造一片海')
  await page.locator('#fold').click()
  for (const [id, label] of [
    ['cat', '喵'],
    ['keeper', '关于这里'],
    ['journal', '开发历程'],
    ['dock', '鱼漂'],
    ['mill', '星鲸'],
  ]) {
    const area = await pin(id).boundingBox()
    expect(area).toBeTruthy()
    await page.mouse.click(
      area!.x + area!.width / 2,
      area!.y + area!.height / 2,
    )
    if (id === 'keeper' || id === 'journal') {
      await expect(page.locator('#heading')).toHaveText(label)
      await page.locator('#fold').click()
    } else await expect(page.locator('#say.show')).toContainText(label)
    if (id === 'dock') {
      await expect(page.locator('#capture')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(pin('mill')).toBeVisible()
    }
  }
  for (const phase of ['晨曦', '晴昼', '落日', '星夜', '深夜', '随当地时间']) {
    await page.locator('#season').click()
    await expect(page.locator('#season')).toHaveAttribute('data-phase', phase)
  }
  await pin('album').click()
  await expect(page.locator('strong')).toHaveText('Frostpeak')
  await expect(page.locator('#landmarks')).toBeHidden()
  await page.keyboard.press('Escape')
  await page.click('#title')
  await page.waitForTimeout(1100)
  await pin('dock').click()
  await page.locator('#say button').click()
  await expect(page.locator('strong')).toHaveText('Prism City')
  expect(errors).toEqual([])
})

test.describe('Portrait interaction', () => {
  test.use({ hasTouch: true })
  test('Touch landmarks and return via lighthouse with reduced motion', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('.tag:visible')).toHaveCount(4)
    await page.locator('#title').tap()
    await expect(page.locator('.pin:visible')).toHaveCount(10)
    for (const screen of [
      { width: 320, height: 640 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
    ]) {
      await page.setViewportSize(screen)
      await page.waitForTimeout(240)
      const targets = await page
        .locator('.pin:visible')
        .evaluateAll((buttons) =>
          buttons.map((b) => {
            const rect = b.getBoundingClientRect()
            const x = rect.left + rect.width / 2,
              y = rect.top + rect.height / 2
            return (
              b.contains(document.elementFromPoint(x, y)) &&
              x > 0 &&
              y > 0 &&
              x < innerWidth &&
              y < innerHeight
            )
          }),
        )
      expect(targets).toHaveLength(10)
      expect(targets.every(Boolean)).toBe(true)
      await page.locator('[data-spot=mail]').tap()
      await expect(page.locator('#choices button').first()).toHaveText(
        '前往 Frostpeak',
      )
      await page.locator('#fold').tap()
    }
    await page.locator('[data-spot=light]').tap()
    await expect(page.locator('#landmarks')).toBeHidden()
    await expect(page.locator('.tag:visible')).toHaveCount(4)
  })
})

test('Zoom out exits home, restores every world, and allows continued dolly', async ({
  page,
}) => {
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.skyTest={view,scene,bodies};',
    })
  })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  await page.locator('#title').click()
  await expect(page.locator('#landmarks')).toBeVisible()
  await page.waitForTimeout(900)
  await page.locator('#title').hover()
  await page.mouse.wheel(0, 65)
  await expect(page.locator('#landmarks')).toBeVisible()
  await page.mouse.wheel(0, 170)
  await expect(page.locator('#landmarks')).toBeHidden()
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  await page.mouse.wheel(0, 880)
  await page.waitForFunction(() => window.skyTest.view.camera.position.z > 69)
  expect(
    await page.evaluate(() =>
      window.skyTest.bodies.every((b) => b.root.visible),
    ),
  ).toBe(true)
  await page.getByRole('button', { name: 'Frostpeak', exact: true }).click()
  await expect(page.locator('strong')).toHaveText('Frostpeak')
})

test('Atmospheric arcs follow their planet centre and scale but stay level through a drag', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.skyTest={view,scene,bodies};',
    })
  })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  for (const [i, name] of [
    [1, 'polar'],
    [3, 'rainbow'],
  ] as const) {
    await page
      .getByRole('button', {
        name: i === 1 ? 'Frostpeak' : 'Cloudpost',
        exact: true,
      })
      .click()
    const sample = () =>
      page.evaluate(
        async ({ i, name }) => {
          await new Promise(requestAnimationFrame)
          await new Promise(requestAnimationFrame)
          const { scene, bodies } = window.skyTest
          const body = bodies[i].root,
            layer = scene.getObjectByName(name)!
          const p = body.position.clone()
          const rel = layer
            .getWorldPosition(p.clone())
            .sub(body.children[0].getWorldPosition(p.clone()))
          return {
            q: layer.getWorldQuaternion(body.quaternion.clone()).toArray(),
            ground: body.quaternion.toArray(),
            offset: rel.toArray(),
            scale: layer.getWorldScale(p).x / body.scale.x,
            visible: layer.visible && layer.parent!.visible,
          }
        },
        { i, name },
      )
    const before = await sample()
    const { width, height } = page.viewportSize()!
    await page.mouse.move(width * 0.5, height * 0.5)
    await page.mouse.down()
    await page.mouse.move(width * 0.5 + 240, height * 0.5 + 151, { steps: 5 })
    await page.mouse.up()
    const after = await sample()
    expect(after.visible).toBeTruthy()
    expect(after.ground).not.toEqual(before.ground)
    expect(after.q).toEqual(before.q)
    expect(after.offset[1]).toBeGreaterThan(1.4)
    expect(after.offset[1]).toBeCloseTo(before.offset[1], 4)
    expect(after.scale).toBeCloseTo(1)
  }
})

test('The Starwhale board clears the footpath and the resident moves between landmarks', async ({
  page,
}) => {
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `
      import { road as pathCentre } from '/src/space/atlas.ts'
      const village = bodies[0].model
      const sign = village.root.getObjectByName('harbor-sign')
      const keeper = village.root.getObjectByName('harbor-keeper')
      const point = sign.position.clone()
      let clearance = Infinity
      const corners = sign.geometry.getAttribute('position')
      for (let i=0;i<corners.count;i++){
        point.fromBufferAttribute(corners,i)
        village.root.worldToLocal(sign.localToWorld(point)).normalize()
        const latitude=Math.acos(point.y)
        const scale=latitude/Math.sin(latitude)
        clearance=Math.min(clearance,point.x*scale-pathCentre(point.z*scale)-0.047)
      }
      document.body.dataset.clearance = String(clearance)
      // Isolate the daily routine from spontaneous greetings.
      village.activity.active=false
      document.body.dataset.routine=[1,24,43,53].map(t=>{
        village.tick(t)
        return keeper.userData.action
      }).join(',')
    `,
    })
  })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  expect(
    Number(await page.locator('body').getAttribute('data-clearance')),
  ).toBeGreaterThan(0.1)
  await expect(page.locator('body')).toHaveAttribute(
    'data-routine',
    'fish,water,walk,read',
  )
})

test('Postcards and title actions are local, with no new tabs or off-site requests', async ({
  page,
  context,
  baseURL,
}) => {
  const outside: string[] = []
  context.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http') && url.origin !== baseURL)
      outside.push(url.origin)
  })
  const popups: string[] = []
  context.on('page', (other) => popups.push(other.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  for (const [name, control, result] of [
    ['Frostpeak', '#viewfinder', '退出取景'],
    ['Prism City', '#channel', '图像'],
    ['Cloudpost', '#copy-print', '再次拓印'],
    ['Astrarium', '#visit', 'Frostpeak'],
  ]) {
    await page.locator('#title').click()
    await page.locator('[data-spot=mail]').click()
    for (const target of [
      'Frostpeak',
      'Prism City',
      'Cloudpost',
      'Astrarium',
    ]) {
      await expect(page.locator('#choices button').first()).toHaveText(
        '前往 ' + target,
      )
      if (target === name) break
      await page.getByText('下一封').click()
    }
    await page.locator('#choices button').first().click()
    await expect(page.locator('strong')).toHaveText(name)
    await page.locator('#title').click()
    await expect(page.locator(control)).toContainText(result)
    if (name === 'Frostpeak') await page.keyboard.press('Escape')
    await page.locator('#brand').click()
  }
  expect(
    await page
      .locator('a[href]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
  ).toEqual([repository, repository])
  expect(page.url()).toBe(baseURL + '/')
  expect(popups).toEqual([])
  expect(outside).toEqual([])
})

test('A seeded close pass never races through the orbit camera', async ({
  page,
}) => {
  await page.route('**/src/cosmos/whale.ts*', async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    const at = source.indexOf('function crossing('),
      end = source.indexOf('export function whale(')
    const body =
      source.slice(0, at) +
      'const randomLeg=generator(50517);\n' +
      source.slice(at, end).replaceAll('Math.random()', 'randomLeg()') +
      source
        .slice(end)
        .replace(/(const nextNear = [^;]*?)Math.random\(\)/, '$1randomLeg()')
    await route.fulfill({ response, body })
  })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        '\nwindow.skyTest={view,scene,tick:universe.tick};view.step=()=>{};',
    })
  })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  const measurement = await page.evaluate(() => {
    const { scene, view, tick } = window.skyTest
    const whale = scene.getObjectByName('star-whale')!
    const depths: number[] = []
    let passes = 0,
      ratio = 1,
      speed = 0
    view.dt = 0
    for (let frame = 0; frame <= 90 * 30; frame++) {
      view.t = frame / 30
      tick(1)
      const z = whale.position.z
      if (whale.userData.route === 'flyby') passes++
      if (frame >= 90)
        ratio = Math.max(ratio, (48 - depths[frame - 90]) / (48 - z))
      if (frame) speed = Math.max(speed, 30 * Math.abs(depths[frame - 1] - z))
      depths.push(z)
    }
    return {
      passes,
      speed,
      ratio,
      nearest: 48 / (2.2 * 1.195) - Math.max(...depths),
    }
  })
  expect(measurement.passes).toBeGreaterThan(800)
  expect(measurement.nearest).toBeGreaterThan(5)
  expect(measurement.ratio).toBeLessThan(1.2)
  expect(measurement.speed).toBeLessThan(3)
})

test('Take a real exposure on the pier, frame the peaks and carry the new print home', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.skyTest={view,scene,bodies};',
    })
  })
  await page.goto('/')
  await page.click('#title')
  await page.click('[data-spot=dock]')
  await page.waitForFunction(() => window.skyTest.view.passage >= 0.99)
  await expect(page.locator('#landmarks')).toBeHidden()
  await page.click('#capture')
  await page.click('#album')
  await expect(page.locator('#negative')).toBeVisible()
  const read = () =>
    page.locator('#negative canvas').evaluate((el: HTMLCanvasElement) => {
      const data = el
        .getContext('2d')!
        .getImageData(0, 0, el.width, el.height).data
      let sum = 0,
        peak = 0
      for (let j = 0; j < data.length; j += 404) {
        sum += data[j]
        peak = Math.max(peak, data[j])
      }
      return { sum, peak }
    })
  const first = await read()
  expect(first.peak).toBeGreaterThan(125)
  await page.keyboard.press('Escape')
  await page.click('#studio')
  await expect(page.locator('strong')).toHaveText('Frostpeak')
  await page.waitForFunction(() => window.skyTest.view.passage < 0.85)
  expect(
    await page.evaluate(() => {
      const { bodies, view } = window.skyTest
      return (
        view.passage <= 0.235 ||
        (bodies[0].root.visible && Math.abs(bodies[0].root.position.x) < 0.04)
      )
    }),
  ).toBe(true)
  await page.waitForFunction(() => window.skyTest.view.passage === 0)
  await page.click('#viewfinder')
  await page.waitForTimeout(1850)
  await page.click('#capture')
  await page.click('#album')
  const second = await read()
  expect(second.sum).not.toEqual(first.sum)
  await page.keyboard.press('Escape')
  await page.click('#return-print')
  await expect(page.locator('#landmarks')).toBeVisible()
  await page.waitForFunction(
    () => window.skyTest.scene.getObjectByName('voyage-print')!.visible,
  )
  await page.click('#album')
  expect(await read()).toEqual(second)
  await page.keyboard.press('Escape')
  await page.mouse.wheel(0, 440)
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  expect(errors).toEqual([])
})

test('Routing, duplicate prints, real destination chart and stable bearings in reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.skyTest={view,scene,bodies};',
    })
  })
  await page.goto('/')
  await expect(page.locator('.tag:visible')).toHaveCount(4)
  const bearing = () =>
    page.evaluate(() => window.skyTest.bodies[3].root.position.toArray())
  const original = await bearing()
  await page.getByRole('button', { name: 'Prism City', exact: true }).click()
  await page.click('#channel')
  await expect(page.locator('#channel')).toContainText('图像')
  const power = () =>
    page.evaluate(() =>
      [0, 1, 2].map(
        (i) =>
          (
            window.skyTest.scene.getObjectByName(
              'channel-' + i,
            ) as import('three').Mesh<
              import('three').BufferGeometry,
              import('three').MeshBasicMaterial
            >
          ).material.opacity > 0.6,
      ),
    )
  await expect.poll(power).toEqual([false, true, false])
  expect(await bearing()).toEqual(original)
  await page.click('#channel')
  await expect.poll(power).toEqual([false, false, true])
  await page.keyboard.press('ArrowRight')
  const copy = () =>
    page.evaluate(() =>
      ['original', 'impression'].map(
        (id) => window.skyTest.scene.getObjectByName(id)!.visible,
      ),
    )
  await expect.poll(copy).toEqual([true, false])
  await page.click('#copy-print')
  await expect.poll(copy).toEqual([true, true])
  await page.keyboard.press('ArrowRight')
  await page.click('#seek')
  await expect(page.locator('#visit')).toContainText('Frostpeak')
  await page.waitForFunction(
    () =>
      window.skyTest.scene.getObjectByName('destination-chart')!.userData
        .target === 1,
  )
  await page.click('#visit')
  await expect(page.locator('strong')).toHaveText('Frostpeak')
  await page.click('#viewfinder')
  await page.click('#capture')
  await expect(page.locator('#return-print')).toBeVisible()
  const buttons = await page.locator('#journey button').evaluateAll((nodes) =>
    nodes.every((n) => {
      const box = n.getBoundingClientRect()
      return box.left >= 0 && box.right <= innerWidth
    }),
  )
  expect(buttons).toBe(true)
  await page.click('#return-print')
  await page.click('[data-spot=dock]')
  await page.mouse.wheel(0, 550)
  await expect(page.locator('.tag:visible')).toHaveCount(4)
})

test.describe('Panorama controls', () => {
  test.use({ reducedMotion: 'reduce', hasTouch: true })
  for (const touch of [false, true]) {
    test(`Pier and mountain follow a ${touch ? 'touch' : 'mouse'} drag without roll`, async ({
      page,
    }) => {
      const width = touch ? 390 : 1280,
        height = touch ? 844 : 800
      await page.setViewportSize({ width, height })
      await page.route('**/src/main.ts*', async (route) => {
        const response = await route.fetch()
        await route.fulfill({
          response,
          body:
            (await response.text()) +
            `
            window.skyTest = {view, bodies}
            scene.onAfterRender = (_, __, camera) => { window.skyTest.lens = camera }
          `,
        })
      })
      await page.goto('/')
      await page.click('#title')
      await page.click('[data-spot=dock]')
      await page.waitForFunction(() => window.skyTest.view.passage === 1)
      const cdp = await page.context().newCDPSession(page)
      const cx = width / 2,
        cy = height / 2
      async function drag(dx: number, dy: number) {
        if (touch) {
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [{ x: cx, y: cy }],
          })
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [{ x: cx + dx, y: cy + dy }],
          })
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchEnd',
            touchPoints: [],
          })
        } else {
          await page.mouse.move(cx, cy)
          await page.mouse.down()
          await page.mouse.move(cx + dx, cy + dy, { steps: 3 })
          await page.mouse.up()
        }
      }
      for (const pier of [true, false]) {
        if (!pier) {
          await page.click('#studio')
          await page.click('#viewfinder')
          await page.waitForFunction(
            () =>
              window.skyTest.lens.fov < 80 && window.skyTest.lens.near < 0.02,
          )
        }
        // Reproject a fixed point initially on the optical axis. Check roll
        // against the actual ground, not the camera's own up property.
        const anchor = await page.evaluate(() => {
          const { lens } = window.skyTest
          return lens.position.clone().set(0, 0, 0).unproject(lens).toArray()
        })
        for (const [dx, dy, x, y] of [
          [80, 0, 80, 0],
          [-160, 0, -80, 0],
          [80, 0, 0, 0],
          [0, -80, 0, -80],
          [0, 160, 0, 80],
          [0, -80, 0, 0],
        ]) {
          await drag(dx, dy)
          const point = await page.evaluate(
            async ({ pier, anchor }) => {
              await new Promise(requestAnimationFrame)
              await new Promise(requestAnimationFrame)
              const { bodies, lens } = window.skyTest
              const home = bodies[0].model!
              const up = pier
                ? home.markers
                    .get('landing')!
                    .clone()
                    .transformDirection(home.root.matrixWorld)
                : lens.position
                    .clone()
                    .set(0, 1, 0)
                    .transformDirection(bodies[1].root.matrixWorld)
              up.transformDirection(lens.matrixWorldInverse)
              const q = lens.position.clone().fromArray(anchor).project(lens)
              return {
                x: (q.x * innerWidth) / 2,
                y: (-q.y * innerHeight) / 2,
                roll: Math.atan2(up.x, up.y),
              }
            },
            { pier, anchor },
          )
          expect(Math.abs(point.roll)).toBeLessThan(0.001)
          expect(Math.abs(point.x - x)).toBeLessThan(5)
          // At high elevation a fixed star traces a slight arc during yaw.
          expect(Math.abs(point.y - y)).toBeLessThan(x && pier ? 16 : 5)
        }
      }
    })
  }
})

test('Three more wheel notches at the home zoom limit descend to the pier', async ({
  page,
}) => {
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()) + '\nwindow.skyTest = { view, bodies };',
    })
  })
  await page.goto('/')
  const hint = page.locator('#subtitle')
  const body = page.locator('body')
  await page.mouse.wheel(0, -1600)
  await expect(hint).toContainText('3 格进入码头')
  await page.waitForFunction(() => window.skyTest.view.camera.position.z < 22)
  // A single oversized wheel event still counts as only one notch.
  await page.mouse.wheel(0, -900)
  await expect(hint).toContainText('2 格进入码头')
  await page.mouse.wheel(0, -120)
  await expect(hint).toContainText('1 格进入码头')
  await expect(body).not.toHaveClass(/on-pier/)
  await page.mouse.wheel(0, -100)
  await expect(body).toHaveClass(/on-pier/)
  await page.waitForFunction(() => window.skyTest.view.passage > 0.15)
  // Enter from the actual close-up, without backing out to the home camera.
  expect(
    await page.evaluate(() => window.skyTest.view.camera.position.z),
  ).toBeLessThan(22)
  await page.waitForFunction(() => window.skyTest.view.passage === 1)
  await expect(page.locator('#capture')).toBeVisible()
  await expect(page.locator('#say')).toContainText('鱼漂')
  await page.mouse.wheel(0, -500)
  await page.mouse.wheel(0, 100)
  await expect(body).not.toHaveClass(/on-pier/)
  await expect(page.locator('.pin:visible')).toHaveCount(10)
  await page.mouse.wheel(0, 500)
  await expect(page.locator('.tag:visible')).toHaveCount(4)
})

test('Pier wheel progress resets and stays local to Tidehaven', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.click('#title')
  const hint = page.locator('#subtitle')
  const body = page.locator('body')
  const forward = () => page.mouse.wheel(0, -100)
  await page.mouse.wheel(0, -1000)
  await forward()
  await expect(hint).toContainText('2 格进入码头')
  await expect(hint).toContainText('3 格进入码头', { timeout: 3000 })
  await forward()
  await forward()
  await expect(hint).toContainText('1 格进入码头')
  await page.mouse.wheel(0, 100)
  await page.mouse.wheel(0, -200)
  await expect(hint).toContainText('3 格进入码头')
  // Fine trackpad deltas accumulate. Line-based wheel deltas use three lines per notch.
  await page.evaluate(() => {
    for (let i = 0; i < 10; i++)
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: -10 }))
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: -3, deltaMode: 1 }))
  })
  await expect(hint).toContainText('1 格进入码头')
  await forward()
  await expect(body).toHaveClass(/on-pier/)
  await page.keyboard.press('Escape')
  await expect(page.locator('#landmarks')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await page.mouse.wheel(0, -1400)
  for (let i = 0; i < 4; i++) await forward()
  await expect(page.locator('strong')).toHaveText('Frostpeak')
  await expect(hint).not.toContainText('码头')
  await expect(body).not.toHaveClass(/on-pier/)
})
