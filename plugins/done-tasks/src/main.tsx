import {
  Collapsible,
  definePlugin,
  Item,
  List,
  type SlotProps,
} from "@doska/plugin-sdk"

function TaskList({ items }: SlotProps["taskList"]) {
  const open = items.filter((item) => !item.checked)
  const done = items.filter((item) => item.checked)

  return (
    <>
      <List>
        {open.map((item) => (
          <Item key={item.key} item={item.key} />
        ))}
      </List>
      {done.length > 0 && (
        <Collapsible summary={`${done.length} done`}>
          <List>
            {done.map((item) => (
              <Item key={item.key} item={item.key} />
            ))}
          </List>
        </Collapsible>
      )}
    </>
  )
}

definePlugin({ taskList: TaskList })
