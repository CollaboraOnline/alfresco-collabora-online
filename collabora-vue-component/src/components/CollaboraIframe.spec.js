// SPDX-FileCopyrightText: 2026 Jeci SARL - https://jeci.fr
//
// SPDX-License-Identifier: MPL-2.0
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import CollaboraIframe from "@/components/CollaboraIframe.vue";

const COLLABORA_URL = "https://collabora.example.com/browser/dist/cool.html?";
const COLLABORA_ORIGIN = "https://collabora.example.com";

function post(data, origin = COLLABORA_ORIGIN) {
  window.dispatchEvent(new MessageEvent("message", { data, origin }));
}

describe("CollaboraIframe", () => {
  let wrapper;
  let requestSubmit;

  beforeEach(() => {
    requestSubmit = vi
      .spyOn(HTMLFormElement.prototype, "requestSubmit")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
    vi.restoreAllMocks();
  });

  function mountEditor(props = {}) {
    wrapper = mount(CollaboraIframe, {
      props: { collaboraUrl: COLLABORA_URL, ...props },
      attachTo: document.body,
    });
    const frame = wrapper.find("#loleafletframe").element;
    const postMessage = vi
      .spyOn(frame.contentWindow, "postMessage")
      .mockImplementation(() => {});
    return { postMessage };
  }

  describe("form", () => {
    it("posts the token to the editor once both URLs are known", async () => {
      mountEditor({
        wopiFileUrl: "https://alfresco.example.com/alfresco/s/wopi/files/1",
        accessToken: "token",
      });
      await wrapper.vm.$nextTick();

      expect(requestSubmit).toHaveBeenCalledTimes(1);
      const form = wrapper.find("#loleafletform");
      expect(form.attributes("action")).toBe(
        `${COLLABORA_URL}WOPISrc=${encodeURIComponent("https://alfresco.example.com/alfresco/s/wopi/files/1")}&lang=en`,
      );
      expect(form.find("input[name=access_token]").element.value).toBe("token");
    });

    it("waits for the WOPI file URL", async () => {
      mountEditor();
      await wrapper.vm.$nextTick();

      expect(requestSubmit).not.toHaveBeenCalled();
    });

    it("gives the iframe the clipboard and fullscreen for the editor origin", () => {
      mountEditor();

      expect(wrapper.find("#loleafletframe").attributes("allow")).toBe(
        `clipboard-read *; clipboard-write *; fullscreen 'self' ${COLLABORA_ORIGIN};`,
      );
    });
  });

  describe("messages from the editor", () => {
    it("answers Frame_Ready with Host_PostmessageReady", () => {
      const { postMessage } = mountEditor();

      post(
        JSON.stringify({
          MessageId: "App_LoadingStatus",
          Values: { Status: "Frame_Ready" },
        }),
      );

      expect(postMessage).toHaveBeenCalledTimes(1);
      const [data, origin] = postMessage.mock.calls[0];
      expect(JSON.parse(data).MessageId).toBe("Host_PostmessageReady");
      expect(origin).toBe(COLLABORA_ORIGIN);
      expect(wrapper.emitted("app-loading-status")).toEqual([
        [{ Status: "Frame_Ready" }],
      ]);
    });

    it("does not answer the other loading states", () => {
      const { postMessage } = mountEditor();

      post({
        MessageId: "App_LoadingStatus",
        Values: { Status: "Document_Loaded" },
      });

      expect(postMessage).not.toHaveBeenCalled();
      expect(wrapper.emitted("app-loading-status")).toEqual([
        [{ Status: "Document_Loaded" }],
      ]);
    });

    it("forwards Doc_ModifiedStatus", () => {
      mountEditor();

      post(
        JSON.stringify({
          MessageId: "Doc_ModifiedStatus",
          Values: { Modified: true },
        }),
      );

      expect(wrapper.emitted("doc-modified")).toEqual([[{ Modified: true }]]);
    });

    it("ignores a message from another origin", () => {
      const { postMessage } = mountEditor();

      post(
        JSON.stringify({
          MessageId: "App_LoadingStatus",
          Values: { Status: "Frame_Ready" },
        }),
        "https://evil.example.com",
      );

      expect(postMessage).not.toHaveBeenCalled();
      expect(wrapper.emitted("app-loading-status")).toBeUndefined();
    });

    it("ignores a message that is not JSON or has no MessageId", () => {
      mountEditor();

      post("not json");
      post(JSON.stringify({ Values: { Modified: true } }));

      expect(wrapper.emitted("doc-modified")).toBeUndefined();
      expect(wrapper.emitted("app-loading-status")).toBeUndefined();
    });

    it("ignores every message without a Collabora URL", () => {
      mountEditor({ collaboraUrl: "" });

      post(JSON.stringify({ MessageId: "Doc_ModifiedStatus", Values: {} }), "");

      expect(wrapper.emitted("doc-modified")).toBeUndefined();
    });

    it("stops listening once unmounted", () => {
      const add = vi.spyOn(window, "addEventListener");
      const remove = vi.spyOn(window, "removeEventListener");
      mountEditor();
      const listener = add.mock.calls.find(([type]) => type === "message")[1];

      wrapper.unmount();
      wrapper = undefined;

      expect(remove).toHaveBeenCalledWith("message", listener);
    });
  });
});
