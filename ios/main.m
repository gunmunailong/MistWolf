#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>

@interface MistGame : UIViewController <WKNavigationDelegate>
@end
@implementation MistGame
- (UIStatusBarStyle)preferredStatusBarStyle { return UIStatusBarStyleLightContent; }
- (void)loadView {
    WKWebView *board = [[WKWebView alloc] initWithFrame:CGRectZero];
    self.view = board;
    board.navigationDelegate = self;
    board.opaque = NO;
    board.backgroundColor = [UIColor colorWithRed:0.03 green:0.07 blue:0.13 alpha:1];
    board.scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
    board.scrollView.bounces = NO;
    NSURL *page = [NSBundle.mainBundle URLForResource:@"index" withExtension:@"html"];
    [board loadFileURL:page allowingReadAccessToURL:page];
}
#if TARGET_OS_SIMULATOR
- (void)webView:(WKWebView *)view didFinishNavigation:(WKNavigation *)nav {
    [view evaluateJavaScript:@"document.title" completionHandler:^(id title, NSError *error) {
        if ([title isEqual:@"MistWolfSmokePassed"]) {
            NSString *path = [NSHomeDirectory() stringByAppendingPathComponent:@"Documents/smoke-ok"];
            [@"OK" writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:nil];
        }
    }];
}
#endif
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView { [webView reload]; }
- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action
        decisionHandler:(void (^)(WKNavigationActionPolicy))reply {
    reply(action.request.URL.isFileURL ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
@end

@interface MistDelegate : UIResponder <UIApplicationDelegate>
@property(nonatomic,strong) UIWindow *window;
@end
@implementation MistDelegate
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {
    self.window = [[UIWindow alloc] initWithFrame:UIScreen.mainScreen.bounds];
    self.window.rootViewController = [MistGame new];
    [self.window makeKeyAndVisible];
    return YES;
}
@end

int main(int argc, char **argv) {
    @autoreleasepool {
        return UIApplicationMain(argc, argv, nil, NSStringFromClass(MistDelegate.class));
    }
}
