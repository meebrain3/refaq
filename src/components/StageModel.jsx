import { useEffect, useRef, useState } from 'react'

// موديل 3D صغير جنب بانر المرحلة.
// بيتحمّل بس لما البانر يقرّب يظهر، وبيرسم مرة واحدة: مفيش ظلال ولا إضاءة تقيلة ولا لفّة مستمرة،
// عشان ما يثقلش الموبايل.
export default function StageModel({ src }) {
  const hostRef = useRef(null)
  const [near, setNear] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '300px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!near || !src) return
    let alive = true
    let cleanup = () => {}

    ;(async () => {
      try {
        const THREE = await import('three')
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
        const host = hostRef.current
        if (!alive || !host) return

        const renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: 'low-power'
        })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setClearAlpha(0)
        host.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)

        // مفيش إضاءة: الصورة متطبّقة على الموديل أصلاً فيها النور والظل،
        // فبنرسمها زي ما هي (أرخص وأسرع على الموبايل)

        const loader = new GLTFLoader()
        loader.load(
          src,
          (gltf) => {
            if (!alive) return
            const model = gltf.scene

            model.traverse((obj) => {
              if (!obj.isMesh || !obj.material) return
              const src = Array.isArray(obj.material) ? obj.material[0] : obj.material
              const map = src && src.map ? src.map : null
              if (map) map.colorSpace = THREE.SRGBColorSpace
              obj.material = new THREE.MeshBasicMaterial({
                map,
                color: map ? 0xffffff : src.color || 0xffffff,
                side: THREE.FrontSide
              })
              if (src && src.dispose) src.dispose()
            })

            const box = new THREE.Box3().setFromObject(model)
            const size = box.getSize(new THREE.Vector3())
            const center = box.getCenter(new THREE.Vector3())
            model.position.sub(center)

            const span = Math.max(size.x, size.y, 0.0001)
            model.scale.setScalar(0.92 / span)

            const fov = (camera.fov * Math.PI) / 180
            const dist = 1 / (2 * Math.tan(fov / 2))
            camera.position.set(0, 0, dist)
            camera.lookAt(0, 0, 0)

            // ميل بسيط عشان يبان مجسّم، من غير لفّة تلفّ على ضهره
            model.rotation.y = -0.22

            scene.add(model)

            const draw = () => {
              const w = host.clientWidth || 96
              const h = host.clientHeight || 96
              renderer.setSize(w, h)
              camera.aspect = w / h
              camera.updateProjectionMatrix()
              renderer.render(scene, camera)
            }
            draw()

            const onResize = () => draw()
            window.addEventListener('resize', onResize)

            cleanup = () => {
              window.removeEventListener('resize', onResize)
              scene.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose()
                const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : []
                mats.forEach((m) => {
                  Object.values(m).forEach((v) => {
                    if (v && v.isTexture) v.dispose()
                  })
                  m.dispose()
                })
              })
              renderer.dispose()
              if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
            }
          },
          undefined,
          () => {
            if (alive) setFailed(true)
          }
        )
      } catch (err) {
        if (alive) setFailed(true)
      }
    })()

    return () => {
      alive = false
      cleanup()
    }
  }, [near, src])

  if (failed) return null

  return <span className="stage-model" ref={hostRef} aria-hidden="true" />
}
