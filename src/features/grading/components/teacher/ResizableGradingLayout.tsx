import { MenuFoldOutlined,MenuUnfoldOutlined } from '@ant-design/icons'
import { Splitter } from 'antd'
import { Children,useSyncExternalStore,type ReactNode } from 'react'
import './resizable-grading-layout.css'

const desktopQuery = '(min-width: 1051px)'
function subscribe(onChange: () => void) {
  const query = window.matchMedia(desktopQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function ResizableGradingLayout({ children }: { children: ReactNode }) {
  const desktop = useSyncExternalStore(subscribe, () => window.matchMedia(desktopQuery).matches, () => false)
  const panels = Children.toArray(children)
  if (!desktop) return <div className="assignment-grading__layout">{children}</div>
  return (
    <Splitter
      className="assignment-grading__layout assignment-grading__resizable"
      collapsible={{ icon: {
        start: <MenuFoldOutlined title="Thu gọn / mở sidebar" />,
        end: <MenuUnfoldOutlined title="Thu gọn / mở sidebar" />,
      } }}
    >
      <Splitter.Panel defaultSize="22%" min={200} max="35%" collapsible={{ end: true, showCollapsibleIcon: true }}>{panels[0]}</Splitter.Panel>
      <Splitter.Panel min={360}>{panels[1]}</Splitter.Panel>
      <Splitter.Panel defaultSize="24%" min={220} max="35%" collapsible={{ start: true, showCollapsibleIcon: true }}>{panels[2]}</Splitter.Panel>
    </Splitter>
  )
}
