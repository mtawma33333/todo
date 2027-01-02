import { Title } from "@solidjs/meta";

import { CommandPalette } from "../components/CommandPalette";
import { TodoList } from "../components/TodoList";

export default function Home() {
  return (
    <div class="mx-auto max-w-3xl">
      <Title>Todo</Title>
      <header class="flex items-center justify-between gap-4 border-b border-gray-200 p-4">
        <h1 class="text-xl font-bold">Todo</h1>
        <CommandPalette />
      </header>
      <main>
        <TodoList />
      </main>
    </div>
  );
}
