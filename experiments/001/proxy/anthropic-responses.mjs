import { randomUUID } from "node:crypto";

const supportedTools = new Set(["exec_command", "write_stdin"]);

function textContent(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content) || content.some(part => !["input_text", "output_text"].includes(part.type))) {
    throw new Error("This bridge supports text content");
  }
  return content.map(part => part.text).join("\n");
}

export function anthropicRequest(body) {
  if (body.previous_response_id || !Array.isArray(body.input)) {
    throw new Error("The bridge requires full input history");
  }
  const system = body.instructions ? [body.instructions] : [];
  const messages = [];
  function append(role, ...blocks) {
    const previous = messages.at(-1);
    if (previous?.role === role) previous.content.push(...blocks);
    else messages.push({ role, content: blocks });
  }
  for (const item of body.input) {
    switch (item.type) {
      case "message": {
        const text = textContent(item.content);
        if (item.role === "developer" || item.role === "system") system.push(text);
        else if (text) append(item.role, { type: "text", text });
        break;
      }
      case "function_call":
        append("assistant", {
          type: "tool_use", id: item.call_id, name: item.name, input: JSON.parse(item.arguments),
        });
        break;
      case "function_call_output":
        append("user", { type: "tool_result", tool_use_id: item.call_id, content: textContent(item.output) });
        break;
      default:
        throw new Error("Unsupported Responses input item");
    }
  }
  const tools = (body.tools ?? []).filter(tool => tool.type === "function" && supportedTools.has(tool.name))
    .map(tool => ({ name: tool.name, description: tool.description, input_schema: tool.parameters }));
  return {
    model: body.model,
    max_tokens: body.max_output_tokens ?? 4096,
    ...(system.length ? { system: system.join("\n\n") } : {}),
    messages,
    ...(tools.length ? { tools, tool_choice: { type: "auto", disable_parallel_tool_use: true } } : {}),
  };
}

export function responsesStream(message) {
  const output = [];
  for (const block of message.content) {
    if (block.type === "text") {
      output.push({ id: "msg_" + randomUUID(), type: "message", role: "assistant", status: "completed",
        content: [{ type: "output_text", text: block.text, annotations: [] }] });
    } else if (block.type === "tool_use") {
      output.push({ id: "fc_" + randomUUID(), type: "function_call", status: "completed",
        call_id: block.id, name: block.name, arguments: JSON.stringify(block.input) });

    }
  }
  const response = {
    id: "resp_" + randomUUID(), object: "response", created_at: Math.floor(Date.now() / 1000),
    model: message.model, output,
    status: message.stop_reason === "max_tokens" ? "incomplete" : "completed",
    usage: { input_tokens: message.usage.input_tokens, output_tokens: message.usage.output_tokens,
      total_tokens: message.usage.input_tokens + message.usage.output_tokens },
  };
  let sequence = 0;
  function event(type, data) {
    return `event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: sequence++, ...data })}\n\n`;
  }
  let stream = event("response.created", { response: { ...response, output: [], status: "in_progress" } });
  for (const [output_index, item] of output.entries()) {
    stream += event("response.output_item.added", {
      output_index, item: { ...item, status: "in_progress", ...(item.type === "message" ? { content: [] } : { arguments: "" }) },
    });
    if (item.type === "message") {
      const part = item.content[0];
      const position = { item_id: item.id, output_index, content_index: 0 };
      stream += event("response.content_part.added", { ...position, part: { ...part, text: "" } });
      stream += event("response.output_text.delta", { ...position, delta: part.text });
      stream += event("response.output_text.done", { ...position, text: part.text });
      stream += event("response.content_part.done", { ...position, part });
    } else {
      stream += event("response.function_call_arguments.delta", { item_id: item.id, output_index, delta: item.arguments });
      stream += event("response.function_call_arguments.done", { item_id: item.id, output_index, arguments: item.arguments });
    }
    stream += event("response.output_item.done", { output_index, item });
  }
  const end = response.status === "incomplete" ? "response.incomplete" : "response.completed";
  return stream + event(end, { response }) + "data: [DONE]\n\n";
}
