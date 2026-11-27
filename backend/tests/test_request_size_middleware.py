import asyncio
import unittest

from main import RequestSizeLimitMiddleware


class RequestSizeLimitMiddlewareTests(unittest.TestCase):
    def run_middleware(self, headers, request_messages):
        receive_count = 0
        responses = []
        app_called = False

        async def receive():
            nonlocal receive_count
            receive_count += 1
            if request_messages:
                return request_messages.pop(0)
            return {"type": "http.disconnect"}

        async def send(message):
            responses.append(message)

        async def app(scope, app_receive, app_send):
            nonlocal app_called
            app_called = True
            while True:
                message = await app_receive()
                if message["type"] == "http.disconnect":
                    return
                if not message.get("more_body", False):
                    break
            await app_send(
                {"type": "http.response.start", "status": 200, "headers": []}
            )
            await app_send({"type": "http.response.body", "body": b"ok"})

        middleware = RequestSizeLimitMiddleware(app, max_request_size=4)
        scope = {"type": "http", "headers": headers}
        asyncio.run(middleware(scope, receive, send))
        return app_called, receive_count, responses

    def assert_single_close_response(self, responses, status_code):
        starts = [message for message in responses if message["type"] == "http.response.start"]
        self.assertEqual(len(starts), 1)
        self.assertEqual(starts[0]["status"], status_code)
        headers = dict(starts[0]["headers"])
        self.assertEqual(headers[b"connection"], b"close")

    def test_oversized_content_length_is_rejected_before_body_read(self):
        app_called, receive_count, responses = self.run_middleware(
            [(b"content-length", b"5")], []
        )

        self.assertFalse(app_called)
        self.assertEqual(receive_count, 0)
        self.assert_single_close_response(responses, 413)

    def test_streamed_oversize_returns_one_close_response_without_draining(self):
        app_called, receive_count, responses = self.run_middleware(
            [],
            [{"type": "http.request", "body": b"12345", "more_body": True}],
        )

        self.assertTrue(app_called)
        self.assertEqual(receive_count, 1)
        self.assert_single_close_response(responses, 413)

    def test_malformed_and_negative_content_lengths_are_rejected(self):
        for value in (b"invalid", b"-1"):
            with self.subTest(value=value):
                app_called, receive_count, responses = self.run_middleware(
                    [(b"content-length", value)], []
                )

                self.assertFalse(app_called)
                self.assertEqual(receive_count, 0)
                self.assert_single_close_response(responses, 400)

    def test_duplicate_content_lengths_are_rejected(self):
        for values in (
            (b"4", b"4"),
            (b"4", b"100"),
        ):
            with self.subTest(values=values):
                headers = [(b"content-length", value) for value in values]
                app_called, receive_count, responses = self.run_middleware(
                    headers, []
                )

                self.assertFalse(app_called)
                self.assertEqual(receive_count, 0)
                self.assert_single_close_response(responses, 400)


if __name__ == "__main__":
    unittest.main()
